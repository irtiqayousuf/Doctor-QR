import { Check } from "lucide-react";
import { cn } from "@/lib/cn";

/** DESIGN 5.3. Unavailable slots are not rendered, so there is no disabled state. */
export function SlotButton({ time, selected, onSelect }: { time: string; selected: boolean; onSelect: () => void }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className={cn(
        "flex min-h-12 items-center justify-center gap-1 rounded-control text-body nums ltr-island transition-colors",
        selected
          ? "bg-primary-gradient font-semibold text-white"
          : "border border-field-border bg-paper active:bg-paper-shade",
      )}
    >
      {selected && <Check aria-hidden className="size-4" />}
      {time}
    </button>
  );
}

export interface SlotGroup {
  label: string; // "Morning" | "Afternoon" | "Evening"
  slots: string[];
}

export function SlotGrid({
  groups,
  value,
  onChange,
  label,
}: {
  groups: SlotGroup[];
  value: string | null;
  onChange: (t: string) => void;
  label: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-col gap-6">
      {groups
        .filter((g) => g.slots.length > 0)
        .map((g) => (
          <div key={g.label}>
            <h3 className="mb-2 text-body font-semibold">{g.label}</h3>
            <div className="grid grid-cols-3 gap-2">
              {g.slots.map((t) => (
                <SlotButton key={t} time={t} selected={value === t} onSelect={() => onChange(t)} />
              ))}
            </div>
          </div>
        ))}
    </div>
  );
}
