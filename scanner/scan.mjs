// Pahunch scanner: loads each home page in a real Chromium, runs axe-core
// (WCAG 2.0/2.1 A and AA rules) and writes the results to data/.
//
// Usage:
//   node scanner/scan.mjs                 scan every entity in data/entities.json
//   node scanner/scan.mjs --only zerodha  scan one entity (no files written)
//   node scanner/scan.mjs --url http://localhost:3000/  scan any URL (no files written)

import { chromium, devices } from "playwright";
import { createRequire } from "node:module";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const AXE_PATH = require.resolve("axe-core/axe.min.js");
const AXE_VERSION = require("axe-core/package.json").version;
const PLAYWRIGHT_VERSION = require("playwright/package.json").version;

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DATA = path.join(ROOT, "data");
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];
const DEVICE = devices["Pixel 7"];
const CONCURRENCY = 3;
const NAV_TIMEOUT = 45_000;
const SETTLE_MS = 4_000;
const BLOCK_TITLE = /access denied|attention required|just a moment|forbidden|captcha|request rejected|blocked|not acceptable|error 40\d|error 50\d/i;

const args = process.argv.slice(2);
const LOCATION = process.env.SCAN_LOCATION || "Local machine";
const only = args.includes("--only") ? args[args.indexOf("--only") + 1] : null;
const adhocUrl = args.includes("--url") ? args[args.indexOf("--url") + 1] : null;

/** Turn axe tags like "wcag143" into WCAG success criteria like "1.4.3". */
function criteriaFromTags(tags) {
  return tags
    .map((t) => /^wcag(\d)(\d)(\d+)$/.exec(t))
    .filter(Boolean)
    .map((m) => `${m[1]}.${m[2]}.${m[3]}`);
}

function levelFromTags(tags) {
  if (tags.some((t) => t === "wcag2a" || t === "wcag21a")) return "A";
  if (tags.some((t) => t === "wcag2aa" || t === "wcag21aa")) return "AA";
  return null;
}

function trim(str, max) {
  if (!str) return "";
  const s = str.replace(/\s+/g, " ").trim();
  return s.length > max ? `${s.slice(0, max)}…` : s;
}

async function scanUrl(browser, url) {
  // bypassCSP lets the axe-core script run on pages whose Content Security Policy blocks injected scripts.
  const context = await browser.newContext({ ...DEVICE, locale: "en-IN", timezoneId: "Asia/Kolkata", bypassCSP: true });
  const page = await context.newPage();
  const started = Date.now();
  const result = { requestedUrl: url, scannedAt: new Date().toISOString() };
  try {
    const response = await page.goto(url, { waitUntil: "domcontentloaded", timeout: NAV_TIMEOUT });
    result.httpStatus = response ? response.status() : null;
    await page.waitForLoadState("networkidle", { timeout: 15_000 }).catch(() => {});
    await page.waitForTimeout(SETTLE_MS);
    result.finalUrl = page.url();
    result.title = trim(await page.title(), 160);
    result.elementCount = await page.evaluate(() => document.querySelectorAll("*").length);
    result.accessibilityLink = await page.evaluate(() =>
      Array.from(document.querySelectorAll("a")).some((a) =>
        /accessib/i.test(`${a.textContent} ${a.getAttribute("href") || ""} ${a.getAttribute("aria-label") || ""}`)
      )
    );

    const blocked =
      (result.httpStatus && result.httpStatus >= 400) ||
      BLOCK_TITLE.test(result.title || "") ||
      result.elementCount < 40;
    if (blocked) {
      result.status = "blocked";
      result.note = `Page looked like a block or error page (HTTP ${result.httpStatus}, ${result.elementCount} elements, title "${result.title}"). Not ranked.`;
      return result;
    }

    await page.addScriptTag({ path: AXE_PATH });
    const axe = await page.evaluate(async (tags) => {
      // eslint-disable-next-line no-undef
      const r = await window.axe.run(document, { runOnly: { type: "tag", values: tags }, resultTypes: ["violations"] });
      return {
        violations: r.violations.map((v) => ({
          id: v.id,
          impact: v.impact,
          help: v.help,
          description: v.description,
          helpUrl: v.helpUrl,
          tags: v.tags,
          nodes: v.nodes.map((n) => ({ target: n.target.join(" "), html: n.html, summary: n.failureSummary })),
        })),
        passes: r.passes.length,
        incomplete: r.incomplete.length,
      };
    }, TAGS);

    result.status = "ok";
    result.passes = axe.passes;
    result.incomplete = axe.incomplete;
    result.violations = axe.violations.map((v) => ({
      id: v.id,
      impact: v.impact,
      help: v.help,
      description: v.description,
      helpUrl: v.helpUrl,
      criteria: criteriaFromTags(v.tags),
      level: levelFromTags(v.tags),
      count: v.nodes.length,
      examples: v.nodes.slice(0, 5).map((n) => ({
        target: trim(n.target, 200),
        html: trim(n.html, 240),
        summary: trim(n.summary, 400),
      })),
    }));
    return result;
  } catch (err) {
    result.status = "error";
    result.note = trim(String(err && err.message ? err.message : err), 300);
    return result;
  } finally {
    result.durationMs = Date.now() - started;
    await context.close();
  }
}

function summarise(r) {
  if (r.status !== "ok") return { status: r.status };
  const v = r.violations;
  const bySeverity = { critical: 0, serious: 0, moderate: 0, minor: 0 };
  for (const x of v) bySeverity[x.impact || "minor"] += x.count;
  return {
    status: "ok",
    rulesFailed: v.length,
    elementsAffected: v.reduce((a, x) => a + x.count, 0),
    criticalOrSerious: bySeverity.critical + bySeverity.serious,
    bySeverity,
    criteriaFailed: [...new Set(v.flatMap((x) => x.criteria))].sort(),
  };
}

async function pool(items, size, fn) {
  const out = new Array(items.length);
  let i = 0;
  await Promise.all(
    Array.from({ length: Math.min(size, items.length) }, async () => {
      while (i < items.length) {
        const idx = i++;
        out[idx] = await fn(items[idx], idx);
      }
    })
  );
  return out;
}

async function main() {
  const browser = await chromium.launch();
  try {
    if (adhocUrl) {
      const r = await scanUrl(browser, adhocUrl);
      console.log(JSON.stringify({ ...summarise(r), title: r.title, note: r.note }, null, 2));
      for (const v of r.violations || []) console.log(`- ${v.id} (${v.impact}) x${v.count}: ${v.help}`);
      return;
    }

    const { entities } = JSON.parse(await readFile(path.join(DATA, "entities.json"), "utf8"));
    const list = only ? entities.filter((e) => e.slug === only) : entities;
    if (!list.length) throw new Error(`No entity with slug "${only}"`);

    const results = await pool(list, CONCURRENCY, async (e) => {
      let r = await scanUrl(browser, e.url);
      if (r.status === "error") {
        // One retry for network hiccups.
        await new Promise((res) => setTimeout(res, 5_000));
        r = await scanUrl(browser, e.url);
      }
      const s = summarise(r);
      console.log(
        `${e.slug}: ` + (s.status === "ok" ? `${s.rulesFailed} checks failed, ${s.elementsAffected} elements` : `${r.status} (${r.note || ""})`)
      );
      return { slug: e.slug, ...r, summary: s };
    });

    if (only) {
      console.log(JSON.stringify(results[0], null, 2));
      return;
    }

    const scan = {
      scannedAt: new Date().toISOString(),
      tool: {
        axeCore: AXE_VERSION,
        playwright: PLAYWRIGHT_VERSION,
        browser: "Chromium",
        device: "Pixel 7 (mobile)",
        tags: TAGS,
        location: LOCATION,
      },
      results,
    };
    const day = scan.scannedAt.slice(0, 10);
    const ok = results.filter((r) => r.status === "ok").length;
    await mkdir(path.join(DATA, "history"), { recursive: true });
    // A run that reaches far fewer sites than the published one (common when sites block
    // overseas CI machines) is kept for the record but does not replace the published results.
    let prevOk = 0;
    try {
      const prev = JSON.parse(await readFile(path.join(DATA, "latest.json"), "utf8"));
      prevOk = (prev.results || []).filter((r) => r.status === "ok").length;
    } catch {}
    const complete = args.includes("--force") || (prevOk === 0 ? ok > 0 : ok >= Math.ceil(prevOk * 0.8));
    const historyFile = complete ? `${day}.json` : `${day}-partial.json`;
    await writeFile(path.join(DATA, "history", historyFile), JSON.stringify(scan, null, 2));
    if (complete) await writeFile(path.join(DATA, "latest.json"), JSON.stringify(scan, null, 2));
    console.log(
      `\nDone: ${ok}/${results.length} scanned. Saved data/history/${historyFile}` +
        (complete ? " and updated data/latest.json." : `. Previous run reached ${prevOk} sites, so data/latest.json was left unchanged.`)
    );
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
