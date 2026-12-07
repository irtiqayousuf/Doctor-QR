"use client";

import { useEffect, useState } from "react";
import type { ListedDoctor } from "@/lib/api/mock-data";
import { formatTime } from "@/lib/time";
import { cn } from "@/lib/cn";

type Status = { tone: "open" | "soon" | "closed"; label: string; detail?: string };

const mins = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};

/** Works out "Open now / Opens at / Closed today" from sessions and closed weekdays. */
export function openStatus(doc: Pick<ListedDoctor, "sessions" | "closedWeekdays">, now = new Date()): Status {
  const isoDay = ((now.getDay() + 6) % 7) + 1; // 1 = Monday … 7 = Sunday
  const t = now.getHours() * 60 + now.getMinutes();
  const sessions = [...doc.sessions].sort((a, b) => mins(a.from) - mins(b.from));

  if (!doc.closedWeekdays.includes(isoDay)) {
    const current = sessions.find((s) => t >= mins(s.from) && t < mins(s.to));
    if (current) {
      const left = mins(current.to) - t;
      return left <= 30
        ? { tone: "soon", label: "Closing soon", detail: `until ${formatTime(current.to)}` }
        : { tone: "open", label: "Open now", detail: `until ${formatTime(current.to)}` };
    }
    const next = sessions.find((s) => t < mins(s.from));
    if (next) return { tone: "soon", label: "Closed now", detail: `opens at ${formatTime(next.from)}` };
  }

  // Find the next open day
  for (let i = 1; i <= 7; i++) {
    const day = ((isoDay - 1 + i) % 7) + 1;
    if (!doc.closedWeekdays.includes(day) && sessions[0]) {
      const when = i === 1 ? "tomorrow" : ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"][day - 1];
      return { tone: "closed", label: "Closed", detail: `opens ${when} ${formatTime(sessions[0].from)}` };
    }
  }
  return { tone: "closed", label: "Closed" };
}

const TONE = {
  open: { pill: "bg-green-wash text-green", dot: "bg-green" },
  soon: { pill: "bg-amber-wash text-amber", dot: "bg-amber" },
  closed: { pill: "bg-paper-shade text-ink-muted", dot: "bg-ink-muted" },
};

/** Live badge; recomputes every minute. Renders nothing until mounted (time is browser-only). */
export function OpenStatusBadge({ doc, className }: { doc: Pick<ListedDoctor, "sessions" | "closedWeekdays">; className?: string }) {
  const [status, setStatus] = useState<Status | null>(null);

  useEffect(() => {
    const tick = () => setStatus(openStatus(doc));
    tick();
    const id = setInterval(tick, 60_000);
    return () => clearInterval(id);
  }, [doc]);

  if (!status) return null;
  const tone = TONE[status.tone];

  return (
    <span
      role="status"
      className={cn("inline-flex items-center gap-2 rounded-full px-3 py-1 text-caption font-semibold", tone.pill, className)}
    >
      <span aria-hidden className="relative flex size-2">
        {status.tone === "open" && (
          <span className={cn("absolute inset-0 animate-ping rounded-full opacity-60 motion-reduce:hidden", tone.dot)} />
        )}
        <span className={cn("relative size-2 rounded-full", tone.dot)} />
      </span>
      {status.label}
      {status.detail && <span className="font-normal opacity-80">· {status.detail}</span>}
    </span>
  );
}
