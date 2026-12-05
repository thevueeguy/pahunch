import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { categories, criterionNames, entities, formatDate, rowFor, scanInfo, totals } from "@/lib/data";

export const dynamicParams = false;

export function generateStaticParams() {
  return entities.map((e) => ({ slug: e.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const row = rowFor(slug);
  return { title: row ? `${row.name} accessibility check` : "Platform" };
}

const impactOrder = { critical: 0, serious: 1, moderate: 2, minor: 3 } as const;

export default async function PlatformPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const row = rowFor(slug);
  if (!row) notFound();
  const r = row.result;
  const s = r?.summary;
  const ok = s && s.status === "ok";
  const t = totals();
  const violations = [...(r?.violations ?? [])].sort(
    (a, b) => impactOrder[a.impact ?? "minor"] - impactOrder[b.impact ?? "minor"] || b.count - a.count
  );

  return (
    <>
      <p className="small">
        <Link href="/">← All platforms</Link>
      </p>
      <h1>{row.name}</h1>
      <p className="lead">
        {categories[row.category]}. Home page checked against WCAG 2.1 levels A and AA with automated tests.
      </p>

      {!r && <p className="callout">This platform has not been scanned yet.</p>}

      {r && !ok && (
        <div className="callout">
          <p>
            <strong>Could not be scanned in the latest run.</strong> The page blocked our automated test browser (some sites block automated visits or visits
            from outside India) or failed to load, so it is not ranked. This says nothing about its accessibility.
          </p>
          {r.note && <p className="small muted">{r.note}</p>}
        </div>
      )}

      {r && ok && (
        <ul className="stats" aria-label="Summary">
          <li>
            <span className="num">
              {row.rank} of {t.scanned}
            </span>
            rank among scanned platforms
          </li>
          <li>
            <span className="num">{s.rulesFailed}</span>
            automated checks failed
          </li>
          <li>
            <span className="num">{s.criticalOrSerious}</span>
            critical or serious elements
          </li>
          <li>
            <span className="num">{s.elementsAffected}</span>
            affected elements in total
          </li>
        </ul>
      )}

      {r && (
        <>
          <h2>Scan details</h2>
          <dl className="facts">
            <dt>Page requested</dt>
            <dd>
              <a href={r.requestedUrl}>{r.requestedUrl}</a>
            </dd>
            {r.finalUrl && r.finalUrl !== r.requestedUrl && (
              <>
                <dt>Page loaded</dt>
                <dd>{r.finalUrl}</dd>
              </>
            )}
            {r.title && (
              <>
                <dt>Page title</dt>
                <dd>{r.title}</dd>
              </>
            )}
            <dt>Scanned on</dt>
            <dd>{formatDate(r.scannedAt)}</dd>
            {scanInfo.tool && (
              <>
                <dt>Tools</dt>
                <dd>
                  axe-core {scanInfo.tool.axeCore}, Playwright {scanInfo.tool.playwright}, {scanInfo.tool.browser}, {scanInfo.tool.device}
                </dd>
                {scanInfo.tool.location && (
                  <>
                    <dt>Scanned from</dt>
                    <dd>{scanInfo.tool.location}</dd>
                  </>
                )}
              </>
            )}
            {ok && (
              <>
                <dt>Checks passed</dt>
                <dd>{r.passes}</dd>
                <dt>Needs a human to review</dt>
                <dd>{r.incomplete} checks the tool could not decide</dd>
                <dt>Link mentioning accessibility</dt>
                <dd>{r.accessibilityLink ? "Found on the home page" : "Not found on the home page"}</dd>
              </>
            )}
          </dl>
        </>
      )}

      {ok && violations.length > 0 && (
        <>
          <h2>Issues found ({violations.length})</h2>
          <p className="prose muted">Sorted by severity. Each check links to a guide explaining the problem and how to fix it.</p>
          {violations.map((v) => (
            <article className="issue" key={v.id}>
              <h3>{v.help}</h3>
              <div className="meta">
                <span className={`badge impact-${v.impact ?? "minor"}`}>{v.impact ?? "minor"}</span>
                <span>
                  {v.count} element{v.count === 1 ? "" : "s"}
                </span>
                {v.criteria.length > 0 && (
                  <span>
                    WCAG {v.criteria.map((c) => `${c}${criterionNames[c] ? ` ${criterionNames[c]}` : ""}`).join(", ")}
                    {v.level ? ` (level ${v.level})` : ""}
                  </span>
                )}
                <span>
                  Check: <code>{v.id}</code>
                </span>
              </div>
              <p>{v.description}</p>
              <p>
                <a href={v.helpUrl}>How to fix &ldquo;{v.id}&rdquo; (Deque University)</a>
              </p>
              <details>
                <summary>
                  Show {v.examples.length} example{v.examples.length === 1 ? "" : "s"} from the page
                </summary>
                {v.examples.map((ex, i) => (
                  <div key={i}>
                    <p className="small">
                      Element: <code>{ex.target}</code>
                    </p>
                    <pre>{ex.html}</pre>
                  </div>
                ))}
              </details>
            </article>
          ))}
        </>
      )}

      {ok && violations.length === 0 && (
        <p className="callout">No automatically detectable WCAG A or AA failures on the home page. A manual review could still find problems.</p>
      )}

      <p className="small muted">
        Raw results for every platform: <a href="/data/latest.json">latest.json</a>. Think something here is wrong?{" "}
        <a href="https://github.com/thevueeguy/pahunch/issues/new">Open an issue</a>.
      </p>
    </>
  );
}
