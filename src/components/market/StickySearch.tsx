"use client";

import { cn } from "@/lib/cn";
import { SearchBar } from "./SearchBar";
import { SpecialtyRow } from "./SpecialtyRow";

/** Search and filters together in one bar fixed to the top, shown once the hero scrolls away. */
export function StickySearch({ visible }: { visible: boolean }) {
  return (
    <div
      aria-hidden={!visible}
      inert={!visible}
      className={cn(
        "fixed inset-x-0 top-0 z-40 border-b border-rule bg-paper/95 shadow-raised backdrop-blur transition-transform duration-200",
        visible ? "translate-y-0" : "-translate-y-full",
      )}
    >
      {/* One row: Filters, then the search field */}
      <div className="mx-auto flex w-full max-w-5xl items-center gap-2 px-4 py-2">
        <SpecialtyRow animate={false} filtersOnly />
        <SearchBar compact />
      </div>
    </div>
  );
}
