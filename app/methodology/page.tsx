import type { Metadata } from "next";
import { formatDate, scanInfo } from "@/lib/data";

export const metadata: Metadata = { title: "Methodology" };

export default function MethodologyPage() {
  const tool = scanInfo.tool;
  return (
    <div className="prose">
      <h1>Methodology</h1>
      <p className="lead">How each platform is tested, how the ranking works, and what the results can and cannot tell you.</p>

      <h2>What is tested</h2>
      <ul>
        <li>
          The public home page of each platform listed in{" "}
          <a href="https://github.com/thevueeguy/pahunch/blob/main/data/entities.json">data/entities.json</a>: stock brokers, exchanges, depositories, mutual
          fund houses and registrars, all regulated by SEBI.
        </li>
        <li>
          WCAG 2.0 and 2.1 success criteria at levels A and AA. SEBI&rsquo;s July 2025 circular names WCAG 2.1 (or later) alongside GIGW and IS 17802.
        </li>
        <li>Logged-in areas, mobile apps and PDFs are not tested yet.</li>
      </ul>

      <h2>How</h2>
      <ol>
        <li>
          Each page is opened in Chromium through Playwright, emulating a Pixel 7 phone with an Indian locale, since Indian internet use is largely mobile-first.
        </li>
        <li>The scanner waits for the page to settle, then runs the open-source axe-core rules library limited to WCAG A and AA rules.</li>
        <li>
          If the page returns an error, shows a block or captcha page, or has almost no content, it is marked &ldquo;could not be scanned&rdquo; and left out
          of the ranking rather than scored as clean.
        </li>
        <li>
          Every result is saved, with the element selector and HTML snippet for each failure, in{" "}
          <a href="/data/latest.json">latest.json</a> and a dated file in <code>data/history</code>.
        </li>
      </ol>
      {tool && (
        <p className="muted">
          Latest run: {formatDate(scanInfo.scannedAt)} with axe-core {tool.axeCore} and Playwright {tool.playwright}
          {tool.location ? `, from ${tool.location}` : ""}.
        </p>
      )}

      <h2>How the ranking works</h2>
      <p>Platforms are ordered by, in turn:</p>
      <ol>
        <li>the number of different automated checks the page fails (fewer is better),</li>
        <li>the number of page elements with a critical or serious failure,</li>
        <li>the total number of affected elements.</li>
      </ol>
      <p>There is no invented composite score; every number can be traced to the raw data.</p>

      <h2>Limits</h2>
      <ul>
        <li>
          Automated testing finds only part of all accessibility problems.{" "}
          <a href="https://www.deque.com/automated-accessibility-testing-coverage/">Deque&rsquo;s study of over 2,000 audits</a> found automated axe tests
          caught about 57% of issues by volume. Keyboard use, screen-reader flow and meaningful alt text need a human.
        </li>
        <li>A home page is one page. Account opening, login and KYC journeys matter more to users and are planned next.</li>
        <li>Content inside embedded frames (iframes), such as third-party chat widgets, is not tested.</li>
        <li>Results are a snapshot. Sites change, and a scan can be affected by A/B tests, pop-ups or regional content.</li>
        <li>
          Some sites block automated browsers, or visitors from outside India. Weekly scans run on GitHub&rsquo;s servers, so these sites can show as
          &ldquo;could not be scanned&rdquo;. A run that reaches far fewer sites than the published one is saved but not published.
        </li>
      </ul>

      <h2>Language used on this site</h2>
      <p>
        Results describe &ldquo;automatically detected issues&rdquo; on a date. This site does not say any platform is or is not compliant with SEBI&rsquo;s
        circulars; only a full audit can establish that.
      </p>

      <h2>Corrections and right of reply</h2>
      <p>
        If you represent a listed platform or find an error, please{" "}
        <a href="https://github.com/thevueeguy/pahunch/issues/new">open a GitHub issue</a>. Verified corrections are applied and noted.
      </p>

      <h2>Run it yourself</h2>
      <pre>{`git clone https://github.com/thevueeguy/pahunch
cd pahunch && npm install
npx playwright install chromium
npm run scan`}</pre>

      <h2>Next</h2>
      <ul>
        <li>Login, account-opening and complaint pages for each platform.</li>
        <li>Hands-on screen reader tests of account opening, with recordings.</li>
        <li>Suggested code fixes for each issue, drafted with AI and reviewed by a person.</li>
        <li>Trend lines from weekly scans.</li>
      </ul>
    </div>
  );
}
