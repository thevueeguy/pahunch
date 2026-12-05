import Link from "next/link";
import Countdown from "./components/Countdown";
import Leaderboard from "./components/Leaderboard";
import { categories, formatDate, regulationTimeline, rows, scanInfo, totals } from "@/lib/data";

export default function Home() {
  const t = totals();
  const hasData = t.scanned > 0;

  return (
    <>
      <h1>How accessible are India&rsquo;s investing platforms?</h1>
      <p className="lead">
        An open, regularly updated check of {t.total} SEBI-regulated brokers, exchanges, depositories, fund houses and registrars against WCAG 2.1
        levels A and AA, using automated tests that anyone can rerun.
      </p>

      <Countdown deadline={regulationTimeline.deadline} label={regulationTimeline.deadlineLabel} />

      {hasData ? (
        <ul className="stats" aria-label="Latest scan at a glance">
          <li>
            <span className="num">
              {t.scanned}/{t.total}
            </span>
            home pages scanned on {formatDate(scanInfo.scannedAt)}
          </li>
          <li>
            <span className="num">{t.withIssues}</span>
            of those had at least one automatically detected WCAG failure
          </li>
          <li>
            <span className="num">{t.elements.toLocaleString("en-IN")}</span>
            page elements affected in total
          </li>
          <li>
            <span className="num">{t.withA11yLink}</span>
            have a link mentioning accessibility on their home page
          </li>
        </ul>
      ) : (
        <p className="callout">The first scan has not been published yet.</p>
      )}

      {hasData && t.topRules.length > 0 && (
        <>
          <h2>Most common problems</h2>
          <ol className="prose">
            {t.topRules.map((r) => (
              <li key={r.id}>
                {r.help} <span className="muted">({r.sites} of {t.scanned} sites)</span>
              </li>
            ))}
          </ol>
        </>
      )}

      <h2>The tracker</h2>
      <p className="prose">
        Ranked by the number of different automated checks a home page fails, then by how many critical or serious elements it has. Select a platform
        to see every issue, the WCAG criterion it maps to, and the exact element on the page.
      </p>
      <Leaderboard rows={rows()} categories={categories} />

      <div className="callout">
        <p>
          <strong>What this is, and isn&rsquo;t.</strong> Automated tools catch only part of all accessibility problems, so a low count is not proof that a
          site is accessible, and these results are not a judgement of legal compliance. They are a reproducible starting point.{" "}
          <Link href="/methodology/">Read the methodology</Link>.
        </p>
      </div>
    </>
  );
}
