"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { SlidersHorizontal, Stethoscope } from "lucide-react";
import { Button, SideSheet } from "@/components/ui";
import { CITIES, SPECIALITIES } from "@/lib/api/mock-data";
import { cn } from "@/lib/cn";

const FEES = [
  { value: "", label: "Any" },
  { value: "300", label: "Up to ₹300" },
  { value: "500", label: "Up to ₹500" },
  { value: "800", label: "Up to ₹800" },
];

const chip =
  "inline-flex min-h-12 shrink-0 items-center gap-2 whitespace-nowrap rounded-full border border-rule bg-paper px-4 text-body active:bg-paper-shade";

function ChoiceGroup({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: string; label: string }[];
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <fieldset>
      <legend className="pb-2.5 text-caption font-semibold tracking-wide text-ink-muted uppercase">{label}</legend>
      <div className="flex flex-wrap gap-1.5">
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            aria-pressed={value === o.value}
            onClick={() => onChange(o.value)}
            className={cn(
              "min-h-8 rounded-full border px-3 text-caption transition-colors",
              value === o.value
                ? "border-ink-blue bg-ink-blue font-semibold text-on-strong"
                : "border-rule text-ink hover:border-ink-blue hover:text-ink-blue",
            )}
          >
            {o.label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

/** One scrollable row: Filters first, then specialty shortcuts. */
export function SpecialtyRow({ animate = true, filtersOnly = false }: { animate?: boolean; filtersOnly?: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [speciality, setSpeciality] = useState("");
  const [city, setCity] = useState("");
  const [fee, setFee] = useState("");

  // Start from the filters already in the URL, so the drawer reflects the current search
  function openFilters() {
    const p = new URLSearchParams(window.location.search);
    const q = p.get("q") ?? "";
    setSpeciality(SPECIALITIES.includes(q) ? q : "");
    setCity(p.get("city") ?? "");
    setFee(p.get("maxFee") ?? "");
    setOpen(true);
  }

  function apply() {
    const p = new URLSearchParams();
    if (speciality) p.set("q", speciality);
    if (city) p.set("city", city);
    if (fee) p.set("maxFee", fee);
    setOpen(false);
    router.push(`/doctors${p.size ? `?${p}` : ""}`);
  }

  return (
    <>
      <ul className={filtersOnly ? "flex" : "-mx-4 flex gap-2 overflow-x-auto px-4 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"}>
        <li>
          <button type="button" onClick={openFilters} className={cn(chip, "border-ink-blue font-semibold text-ink-blue")}>
            <SlidersHorizontal aria-hidden className="size-4" />
            Filters
          </button>
        </li>
        {!filtersOnly && SPECIALITIES.map((s, i) => (
          <li key={s} className={animate ? "animate-chip-in" : undefined} style={animate ? { animationDelay: `${300 + i * 80}ms` } : undefined}>
            <Link href={`/doctors?q=${encodeURIComponent(s)}`} className={chip}>
              <Stethoscope aria-hidden className="size-4 text-ink-blue" />
              {s}
            </Link>
          </li>
        ))}
      </ul>

      <SideSheet
        open={open}
        onOpenChange={setOpen}
        title="Filters"
        footer={
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => { setSpeciality(""); setCity(""); setFee(""); }}
              className="min-h-11 shrink-0 whitespace-nowrap px-3 text-body-small font-semibold text-ink-muted underline-offset-4 hover:text-ink hover:underline"
            >
              Clear all
            </button>
            <Button variant="secondary" onClick={apply}>Show doctors</Button>
          </div>
        }
      >
        <div className="flex flex-col gap-6">
          <ChoiceGroup
            label="Specialty"
            options={[{ value: "", label: "Any" }, ...SPECIALITIES.map((s) => ({ value: s, label: s }))]}
            value={speciality}
            onChange={setSpeciality}
          />
          <ChoiceGroup
            label="City"
            options={[{ value: "", label: "All cities" }, ...CITIES.map((c) => ({ value: c, label: c }))]}
            value={city}
            onChange={setCity}
          />
          <ChoiceGroup label="Consultation fee" options={FEES} value={fee} onChange={setFee} />
        </div>
      </SideSheet>
    </>
  );
}
