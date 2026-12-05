import entitiesFile from "@/data/entities.json";
import latest from "@/data/latest.json";
import regulation from "@/data/regulation.json";

export type Category = "broker" | "mii" | "amc" | "rta";

export type Entity = { slug: string; name: string; category: Category; url: string };

export type Violation = {
  id: string;
  impact: "critical" | "serious" | "moderate" | "minor" | null;
  help: string;
  description: string;
  helpUrl: string;
  criteria: string[];
  level: "A" | "AA" | null;
  count: number;
  examples: { target: string; html: string; summary: string }[];
};

export type Summary =
  | { status: "ok"; rulesFailed: number; elementsAffected: number; criticalOrSerious: number; bySeverity: Record<string, number>; criteriaFailed: string[] }
  | { status: "blocked" | "error" };

export type Result = {
  slug: string;
  requestedUrl: string;
  finalUrl?: string;
  scannedAt: string;
  status: "ok" | "blocked" | "error";
  httpStatus?: number | null;
  title?: string;
  elementCount?: number;
  accessibilityLink?: boolean;
  note?: string;
  passes?: number;
  incomplete?: number;
  violations?: Violation[];
  summary: Summary;
};

export type Row = Entity & { result?: Result; rank?: number };

type Scan = {
  scannedAt: string | null;
  tool: { axeCore: string; playwright: string; browser: string; device: string; tags: string[]; location?: string } | null;
  results: Result[];
};

const scan = latest as unknown as Scan;

export const categories = entitiesFile.categories as Record<Category, string>;
export const entities = entitiesFile.entities as Entity[];
export const scanInfo = { scannedAt: scan.scannedAt, tool: scan.tool };
export const regulationTimeline = regulation;

const okSummary = (r?: Result) => (r && r.summary.status === "ok" ? r.summary : null);

/** Rank: fewest distinct failed checks, then fewest critical/serious elements, then fewest elements. */
export function rows(): Row[] {
  const bySlug = new Map(scan.results.map((r) => [r.slug, r]));
  const all: Row[] = entities.map((e) => ({ ...e, result: bySlug.get(e.slug) }));
  const ranked = all
    .filter((r) => okSummary(r.result))
    .sort((a, b) => {
      const x = okSummary(a.result)!;
      const y = okSummary(b.result)!;
      return x.rulesFailed - y.rulesFailed || x.criticalOrSerious - y.criticalOrSerious || x.elementsAffected - y.elementsAffected;
    });
  ranked.forEach((r, i) => (r.rank = i + 1));
  const unranked = all.filter((r) => !okSummary(r.result));
  return [...ranked, ...unranked];
}

export function totals() {
  const ok = scan.results.filter((r) => r.summary.status === "ok");
  const withIssues = ok.filter((r) => (r.violations?.length ?? 0) > 0).length;
  const elements = ok.reduce((a, r) => a + (r.summary.status === "ok" ? r.summary.elementsAffected : 0), 0);
  const ruleCounts = new Map<string, { help: string; sites: number }>();
  for (const r of ok) {
    for (const v of r.violations ?? []) {
      const cur = ruleCounts.get(v.id) ?? { help: v.help, sites: 0 };
      cur.sites += 1;
      ruleCounts.set(v.id, cur);
    }
  }
  const topRules = [...ruleCounts.entries()]
    .map(([id, v]) => ({ id, ...v }))
    .sort((a, b) => b.sites - a.sites)
    .slice(0, 5);
  const withA11yLink = ok.filter((r) => r.accessibilityLink).length;
  return { scanned: ok.length, total: entities.length, withIssues, elements, topRules, withA11yLink };
}

export function rowFor(slug: string) {
  return rows().find((r) => r.slug === slug);
}

/** Names of the WCAG 2.1 success criteria axe-core checks most often. */
export const criterionNames: Record<string, string> = {
  "1.1.1": "Non-text Content",
  "1.2.2": "Captions (Prerecorded)",
  "1.3.1": "Info and Relationships",
  "1.3.4": "Orientation",
  "1.3.5": "Identify Input Purpose",
  "1.4.1": "Use of Color",
  "1.4.2": "Audio Control",
  "1.4.3": "Contrast (Minimum)",
  "1.4.4": "Resize Text",
  "1.4.12": "Text Spacing",
  "2.1.1": "Keyboard",
  "2.2.1": "Timing Adjustable",
  "2.2.2": "Pause, Stop, Hide",
  "2.4.1": "Bypass Blocks",
  "2.4.2": "Page Titled",
  "2.4.4": "Link Purpose (In Context)",
  "2.5.3": "Label in Name",
  "3.1.1": "Language of Page",
  "3.1.2": "Language of Parts",
  "3.3.2": "Labels or Instructions",
  "4.1.1": "Parsing",
  "4.1.2": "Name, Role, Value",
};

export function formatDate(iso: string | null | undefined) {
  if (!iso) return "not yet";
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" });
}
