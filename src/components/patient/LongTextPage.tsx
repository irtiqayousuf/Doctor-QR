import type { ReactNode } from "react";
import { Banner } from "@/components/ui";
import { PatientShell } from "./PatientShell";

/** DESIGN 15: long text under 70 characters a line. */
export function LongTextPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <PatientShell title="Doctor QR">
      <div className="pt-4">
        <Banner tone="warning">
          Placeholder text. The real privacy notice and terms must be written and reviewed by a lawyer before launch (PRD D-9).
        </Banner>
      </div>
      <article className="mx-auto max-w-[70ch] px-4 pt-6 text-body [&_h2]:pt-6 [&_h2]:pb-2 [&_h2]:text-title-small [&_p]:pb-3">
        <h1 className="pb-4 text-title">{title}</h1>
        {children}
      </article>
    </PatientShell>
  );
}
