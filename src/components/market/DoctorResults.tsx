"use client";

import { useEffect, useState } from "react";
import { SearchX } from "lucide-react";
import { Skeleton, StatusBlock } from "@/components/ui";
import { searchDoctors } from "@/lib/api/doctors";
import type { ListedDoctor } from "@/lib/api/mock-data";
import { DoctorCard } from "./DoctorCard";
import { MarketShell } from "./MarketShell";
import { SearchBar } from "./SearchBar";

export function DoctorResults({ q, city, maxFee }: { q: string; city: string; maxFee: number }) {
  const key = `${q}|${city}|${maxFee}`;
  const [result, setResult] = useState<{ key: string; list: ListedDoctor[] } | null>(null);
  const list = result?.key === key ? result.list : null;

  useEffect(() => {
    searchDoctors(q, city, maxFee).then((l) => setResult({ key: `${q}|${city}|${maxFee}`, list: l }));
  }, [q, city, maxFee]);

  const where = city ? ` in ${city}` : "";
  const fee = maxFee ? `, up to ₹${maxFee}` : "";
  const heading = (q ? `“${q}”${where}` : `All doctors${where}`) + fee;

  return (
    <MarketShell>
      <section className="bg-primary-gradient">
        <div className="mx-auto w-full max-w-5xl px-4 py-6">
          {/* key: reset the fields when the URL changes */}
          <SearchBar key={`${q}|${city}`} initialQuery={q} initialCity={city} />
        </div>
      </section>

      <section className="mx-auto w-full max-w-5xl px-4 pt-6 pb-12">
        <h1 className="text-title-small">{heading}</h1>
        <p aria-live="polite" className="pb-4 text-body-small text-ink-muted">
          {list ? `${list.length} ${list.length === 1 ? "doctor" : "doctors"} found` : "Searching…"}
        </p>

        {!list ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-label="Loading">
            {[0, 1, 2].map((i) => <Skeleton key={i} className="h-48" />)}
          </div>
        ) : list.length === 0 ? (
          <div className="rounded-ticket border border-rule bg-paper">
            <StatusBlock
              icon={<SearchX className="size-10 text-ink-muted" />}
              heading="No doctors found"
              text="Try another specialty, a shorter word, or All cities."
            />
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((d) => <DoctorCard key={d.code} doctor={d} />)}
          </div>
        )}
      </section>
    </MarketShell>
  );
}
