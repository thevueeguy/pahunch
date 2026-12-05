import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

const REPO = "https://github.com/thevueeguy/pahunch";

export const metadata: Metadata = {
  title: {
    default: "Pahunch: India investing platforms accessibility tracker",
    template: "%s | Pahunch",
  },
  description:
    "An open, weekly tracker of how accessible India's SEBI-regulated brokers, exchanges, depositories, fund houses and registrars are, tested against WCAG 2.1 A and AA.",
  openGraph: {
    title: "Pahunch: India investing platforms accessibility tracker",
    description: "Open, reproducible accessibility checks of SEBI-regulated platforms, ahead of SEBI's 31 January 2027 deadline.",
    type: "website",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN">
      <body>
        <a className="skip-link" href="#main">
          Skip to main content
        </a>
        <header className="site">
          <div className="wrap">
            <Link href="/" className="brand" aria-label="Pahunch home">
              Pahunch<span>.</span>
            </Link>
            <nav className="main" aria-label="Main">
              <ul>
                <li><Link href="/">Tracker</Link></li>
                <li><Link href="/regulation/">Regulation timeline</Link></li>
                <li><Link href="/methodology/">Methodology</Link></li>
                <li><a href={REPO}>Code and data</a></li>
              </ul>
            </nav>
          </div>
        </header>
        <main id="main" tabIndex={-1}>
          <div className="wrap">{children}</div>
        </main>
        <footer className="site">
          <div className="wrap">
            <p>
              Pahunch means &ldquo;reach&rdquo; or &ldquo;access&rdquo; in Hindi. Built by{" "}
              <a href="https://github.com/thevueeguy">Sharad Kushwah</a>, an independent project with no link to any regulator or audit firm.
            </p>
            <p>
              Results are automated checks, not a compliance certificate. Spotted an error, or represent a listed platform?{" "}
              <a href={`${REPO}/issues/new`}>Open an issue</a> and it will be reviewed and corrected.
            </p>
            <p>Code: MIT licence. Scan data: CC BY 4.0.</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
