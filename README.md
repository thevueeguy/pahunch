# Pahunch

**An open, reproducible tracker of how accessible India's SEBI-regulated investing platforms are.**

Since July 2025, SEBI has required every regulated entity (brokers, exchanges, depositories, mutual funds, registrars and others) to make its websites and apps accessible to persons with disabilities, following WCAG 2.1, GIGW and IS 17802. The current deadline to finish audits and fix their findings is **31 January 2027** ([SEBI circular, 30 October 2026](https://www.sebi.gov.in/sebi_data/attachdocs/oct-2026/1793363799724.pdf)).

Pahunch ("reach" or "access" in Hindi) checks the home pages of 29 of these platforms with automated WCAG A and AA tests, publishes every result with the exact failing element, and links each finding to its WCAG criterion and a fix guide.

## What's inside

| Path | What it is |
| --- | --- |
| `scanner/scan.mjs` | Playwright + axe-core scanner (Pixel 7 emulation, WCAG 2.0/2.1 A and AA rules) |
| `data/entities.json` | The platforms tracked |
| `data/latest.json` | Latest published results (raw, downloadable at `/data/latest.json`) |
| `data/history/` | Every scan, by date |
| `data/regulation.json` | SEBI circulars and court orders, each with a source link |
| `app/` | Next.js static site: tracker, platform pages, regulation timeline, methodology |
| `.github/workflows/scan.yml` | Weekly scan that commits new results |

## Run it

```bash
npm install
npx playwright install chromium
npm run scan                         # scan every platform, update data/
npm run scan:one -- zerodha          # scan one platform, print results only
node scanner/scan.mjs --url https://example.com/   # scan any page
npm run dev                          # local site at http://localhost:3000
npm run build                        # static export to out/
```

## Method and limits

- Automated tools find only part of all accessibility problems ([Deque's study](https://www.deque.com/automated-accessibility-testing-coverage/) puts axe at about 57% of issues by volume). A low count is not proof of accessibility, and nothing here is a judgement of legal compliance.
- Pages that block the test browser are marked "could not be scanned" and are not ranked.
- A run that reaches fewer than 80% as many sites as the published one is saved to `data/history/*-partial.json` but does not replace the published results.
- Ranking: fewest failed checks, then fewest critical or serious elements, then fewest affected elements. No composite score.

Full methodology: `/methodology` on the site.

## Corrections

Represent a listed platform or found an error? [Open an issue](https://github.com/thevueeguy/pahunch/issues/new).

## Licence

Code: MIT. Scan data in `data/`: CC BY 4.0.
