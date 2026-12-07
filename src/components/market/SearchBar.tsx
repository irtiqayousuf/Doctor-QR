"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, MapPin, Search } from "lucide-react";
import { CITIES } from "@/lib/api/mock-data";

/** Minimal one-line search: what | where | round Search button. Stacks on phones. */
export function SearchBar({
  initialQuery = "",
  initialCity = "",
  compact = false,
}: {
  initialQuery?: string;
  initialCity?: string;
  /** Single row, no shadow: for the sticky bar. */
  compact?: boolean;
}) {
  const router = useRouter();
  const [q, setQ] = useState(initialQuery);
  const [city, setCity] = useState(initialCity);

  function submit(e: FormEvent) {
    e.preventDefault();
    const p = new URLSearchParams();
    if (q.trim()) p.set("q", q.trim());
    if (city) p.set("city", city);
    router.push(`/doctors${p.size ? `?${p}` : ""}`);
  }

  return (
    <form
      role="search"
      onSubmit={submit}
      className={
        compact
          ? "flex min-w-0 flex-1 items-center rounded-full border border-rule bg-paper p-1 text-ink"
          : "flex flex-col gap-1 rounded-sheet bg-paper p-1.5 text-ink shadow-raised sm:flex-row sm:items-center sm:gap-0 sm:rounded-full"
      }
    >
      <label className={compact ? "flex min-h-10 min-w-0 flex-[2] items-center gap-2 px-3" : "flex min-h-12 flex-[2] items-center gap-2 px-4"}>
        <Search aria-hidden className="size-5 shrink-0 text-ink-muted" />
        <span className="sr-only">Doctor, specialty or clinic</span>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Doctor, specialty or clinic"
          className="min-w-0 flex-1 bg-transparent text-body outline-none placeholder:text-ink-muted"
        />
      </label>

      <span aria-hidden className={compact ? "hidden h-6 w-px bg-rule sm:block" : "mx-4 h-px bg-rule sm:mx-0 sm:h-6 sm:w-px"} />

      <label className={compact ? "relative hidden min-h-10 flex-1 items-center gap-2 px-4 sm:flex" : "relative flex min-h-12 flex-1 items-center gap-2 px-4"}>
        <MapPin aria-hidden className="size-5 shrink-0 text-ink-muted" />
        <span className="sr-only">Location</span>
        <select
          value={city}
          onChange={(e) => setCity(e.target.value)}
          className="min-w-0 flex-1 cursor-pointer appearance-none bg-transparent pe-6 text-body outline-none"
        >
          <option value="">All cities</option>
          {CITIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <ChevronDown aria-hidden className="pointer-events-none absolute end-4 size-4 text-ink-muted" />
      </label>

      <button
        type="submit"
        aria-label="Search"
        className={
          compact
            ? "flex size-10 shrink-0 items-center justify-center rounded-full bg-primary-gradient text-white active:bg-primary-pressed"
            : "flex min-h-12 items-center justify-center gap-2 rounded-full bg-primary-gradient px-6 text-body font-semibold text-white active:bg-primary-pressed sm:size-12 sm:px-0"
        }
      >
        <Search aria-hidden className="size-5" />
        <span className={compact ? "sr-only" : "sm:sr-only"}>Search</span>
      </button>
    </form>
  );
}
