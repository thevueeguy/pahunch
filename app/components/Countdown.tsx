"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

function daysUntil(deadline: string) {
  // Deadline is the end of the day in India (23:59:59 IST).
  const end = Date.parse(`${deadline}T23:59:59Z`) - IST_OFFSET_MS;
  return Math.ceil((end - Date.now()) / 86_400_000);
}

export default function Countdown({ deadline, label }: { deadline: string; label: string }) {
  const [days, setDays] = useState<number | null>(null);
  useEffect(() => setDays(daysUntil(deadline)), [deadline]);

  const date = new Date(`${deadline}T00:00:00Z`).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });

  let status = "";
  if (days !== null) status = days > 0 ? `${days} day${days === 1 ? "" : "s"} left` : days === 0 ? "Due today" : `${-days} days past`;

  return (
    <section className="countdown" aria-label="SEBI deadline">
      <strong>{status || date}</strong>
      <span>
        {label}: {date}. <Link href="/regulation/">See every circular</Link>
      </span>
    </section>
  );
}
