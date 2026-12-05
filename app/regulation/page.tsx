import type { Metadata } from "next";
import { regulationTimeline } from "@/lib/data";

export const metadata: Metadata = { title: "Regulation timeline" };

function fmt(d: string) {
  return new Date(`${d}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}

export default function RegulationPage() {
  const { events, deadline, deadlineLabel } = regulationTimeline;
  return (
    <>
      <h1>Regulation timeline</h1>
      <p className="lead">
        Every SEBI-regulated entity must make its websites and apps accessible. The deadline has moved several times; this page lists each step with a
        link to its source.
      </p>
      <ol className="timeline">
        {events.map((e) => (
          <li key={e.date + e.title}>
            <time dateTime={e.date}>{fmt(e.date)}</time>
            <h2>{e.title}</h2>
            <p>{e.body}</p>
            <p className="small">
              Source: <a href={e.url}>{e.source}</a>
            </p>
          </li>
        ))}
        <li className="upcoming">
          <time dateTime={deadline}>{fmt(deadline)}</time>
          <h2>Upcoming: {deadlineLabel}</h2>
          <p>Unless SEBI extends it again, this is the date by which audits and remediation must be complete.</p>
        </li>
      </ol>
      <p className="small muted">
        Some summaries link to secondary sources where the primary circular was not available online. Found a newer circular?{" "}
        <a href="https://github.com/thevueeguy/pahunch/issues/new">Tell us</a>.
      </p>
    </>
  );
}
