"use client";

import { useState } from "react";
import Link from "next/link";
import type { Category, Row } from "@/lib/data";

type Props = { rows: Row[]; categories: Record<Category, string> };

export default function Leaderboard({ rows, categories }: Props) {
  const [filter, setFilter] = useState<"all" | Category>("all");
  const shown = rows.filter((r) => filter === "all" || r.category === filter);
  const options: ["all" | Category, string][] = [["all", "All platforms"], ...(Object.entries(categories) as [Category, string][])];

  return (
    <>
      <fieldset className="filters">
        <legend>Show</legend>
        {options.map(([value, label]) => (
          <label key={value}>
            <input type="radio" name="category" value={value} checked={filter === value} onChange={() => setFilter(value)} />
            <span>{label}</span>
          </label>
        ))}
      </fieldset>

      <div className="table-wrap" role="region" aria-labelledby="board-caption" tabIndex={0}>
        <table>
          <caption id="board-caption">
            {filter === "all" ? "All platforms" : categories[filter]}, ranked by fewest automatically detected issues ({shown.length} shown)
          </caption>
          <thead>
            <tr>
              <th scope="col" className="num">Rank</th>
              <th scope="col">Platform</th>
              <th scope="col">Type</th>
              <th scope="col" className="num">Checks failed</th>
              <th scope="col" className="num">Critical or serious elements</th>
              <th scope="col" className="num">All affected elements</th>
              <th scope="col">Link mentioning accessibility</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((r) => {
              const s = r.result?.summary;
              const ok = s && s.status === "ok";
              return (
                <tr key={r.slug}>
                  <td className="num">{r.rank ?? "–"}</td>
                  <th scope="row">
                    <Link href={`/platform/${r.slug}/`}>{r.name}</Link>
                  </th>
                  <td>{categories[r.category]}</td>
                  {ok ? (
                    <>
                      <td className="num">{s.rulesFailed}</td>
                      <td className="num">{s.criticalOrSerious}</td>
                      <td className="num">{s.elementsAffected}</td>
                      <td>{r.result?.accessibilityLink ? <span className="yes">Yes</span> : "No"}</td>
                    </>
                  ) : (
                    <td colSpan={4} className="muted">
                      {r.result ? "Could not be scanned in the latest run (the site blocked our automated test browser or failed to load). Not ranked." : "Not scanned yet."}
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
