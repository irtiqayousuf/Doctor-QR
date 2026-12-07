import { cn } from "@/lib/cn";

/** DESIGN 5.4. Horizontally scrolling days with availability. */
export interface DayTab {
  id: string;
  label: string; // "Today" or "Tue 3"
  availability: string; // "8 open" | "Full" | "Closed"
}

export function DayTabs({ days, value, onChange }: { days: DayTab[]; value: string; onChange: (id: string) => void }) {
  return (
    <div role="tablist" className="flex gap-2 overflow-x-auto border-b border-rule px-4">
      {days.map((d) => {
        const selected = d.id === value;
        return (
          <button
            key={d.id}
            role="tab"
            aria-selected={selected}
            onClick={() => onChange(d.id)}
            className={cn(
              "flex min-h-12 min-w-20 shrink-0 flex-col items-center border-b-4 px-3 py-2",
              selected ? "border-ink-blue font-semibold" : "border-transparent",
            )}
          >
            <span className="text-body">{d.label}</span>
            <span className="text-body-small text-ink-muted">{d.availability}</span>
          </button>
        );
      })}
    </div>
  );
}
