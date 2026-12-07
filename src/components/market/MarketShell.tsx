"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { QrCode } from "lucide-react";
import { buttonClasses } from "@/components/ui";
import { SESSION_KEY } from "@/lib/api/doctors";
import { CITIES, SPECIALITIES } from "@/lib/api/mock-data";
import { useStored } from "@/lib/useBrowser";

const search = (q?: string, city?: string) => {
  const p = new URLSearchParams();
  if (q) p.set("q", q);
  if (city) p.set("city", city);
  return `/doctors${p.size ? `?${p}` : ""}`;
};

const FOOTER_COLUMNS = [
  {
    title: "Quick links",
    links: [
      { label: "Find a doctor", href: "/doctors" },
      { label: "How it works", href: "/#how-it-works" },
      { label: "Privacy", href: "/privacy" },
      { label: "Terms", href: "/terms" },
    ],
  },
  {
    title: "For doctors",
    links: [
      { label: "Register your clinic", href: "/register" },
      { label: "Doctor login", href: "/login" },
      { label: "Get your booking QR", href: "/register" },
    ],
  },
  {
    title: "Cities",
    links: CITIES.map((c) => ({ label: `Doctors in ${c}`, href: search(undefined, c) })),
  },
];

/** Most searched: specialty + city pairs, shown as chips. */
const MOST_SEARCHED: [string, string][] = [
  ["Dentist", "Srinagar"],
  ["Child specialist", "Srinagar"],
  ["Skin specialist", "Jammu"],
  ["Eye specialist", "Delhi"],
  ["Gynaecologist", "Srinagar"],
  ["General physician", "Mumbai"],
  ["Bone specialist", "Bengaluru"],
  ["ENT specialist", "Jammu"],
];

const chip =
  "inline-flex min-h-8 items-center rounded-full border border-rule px-3 text-caption text-ink-muted transition-colors hover:border-ink-blue hover:text-ink-blue";

/** Marketplace frame: nav bar with Login and Register, content, footer. Same tokens as the patient pages. */
export function MarketShell({ children, overlayNav = false }: { children: ReactNode; overlayNav?: boolean }) {
  const myCode = useStored(SESSION_KEY);

  return (
    <div className="relative flex min-h-dvh flex-col bg-canvas">
      <header className={overlayNav ? "absolute inset-x-0 top-0 z-30" : "border-b border-rule"}>
        <nav className="mx-auto flex min-h-18 w-full max-w-5xl items-center justify-between gap-2 px-4">
          <Link href="/" className="flex items-center gap-2 text-title-small text-ink">
            <span aria-hidden className="flex size-8 items-center justify-center rounded-control bg-primary-gradient text-white">
              <QrCode className="size-5" />
            </span>
            Doctor QR
          </Link>
          <div className="flex items-center gap-2">
            <Link href="/doctors" className={buttonClasses("quiet", false, "hidden sm:inline-flex")}>
              Find doctors
            </Link>
            {myCode ? (
              <Link href={`/doctors/${myCode}`} className={buttonClasses("secondary", false)}>
                My profile
              </Link>
            ) : (
              <>
                <Link href="/login" className={buttonClasses("quiet", false)}>
                  Login
                </Link>
                <Link href="/register" className={buttonClasses("primary", false)}>
                  Register
                </Link>
              </>
            )}
          </div>
        </nav>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="relative overflow-hidden border-t border-rule text-body-small">

        {/* Discovery: specialties and most searched */}
        <div className="relative mx-auto grid w-full max-w-5xl gap-6 border-b border-rule px-4 pt-10 pb-8 md:grid-cols-2">
          <nav aria-label="Browse by specialty">
            <h2 className="pb-3 text-caption font-semibold tracking-wide text-ink uppercase">Browse by specialty</h2>
            <ul className="flex flex-wrap gap-2">
              {SPECIALITIES.map((s) => (
                <li key={s}><Link href={search(s)} className={chip}>{s}</Link></li>
              ))}
            </ul>
          </nav>
          <nav aria-label="Most searched">
            <h2 className="pb-3 text-caption font-semibold tracking-wide text-ink uppercase">Most searched</h2>
            <ul className="flex flex-wrap gap-2">
              {MOST_SEARCHED.map(([s, c]) => (
                <li key={s + c}>
                  <Link href={search(s, c)} className={chip}>{s} in {c}</Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <div className="relative mx-auto grid w-full max-w-5xl gap-8 px-4 pt-8 pb-8 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1fr]">
          {/* Brand */}
          <div className="flex flex-col gap-3">
            <Link href="/" className="flex w-fit items-center gap-2 text-title-small text-ink">
              <span aria-hidden className="flex size-8 items-center justify-center rounded-control bg-primary-gradient text-white">
                <QrCode className="size-5" />
              </span>
              Doctor QR
            </Link>
            <p className="max-w-xs text-ink-muted">
              Scan, book, and know your turn time. No app, no endless waiting room.
            </p>
            <p className="text-caption text-ink-muted">English · हिन्दी · اردو</p>
          </div>

          {FOOTER_COLUMNS.map((col) => (
            <nav key={col.title} aria-label={col.title}>
              <h2 className="pb-3 text-caption font-semibold tracking-wide text-ink uppercase">{col.title}</h2>
              <ul className="flex flex-col gap-2">
                {col.links.map((l) => (
                  <li key={l.label}>
                    <Link href={l.href} className="text-ink-muted transition-colors hover:text-ink-blue">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="relative border-t border-rule">
          <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-4 text-caption text-ink-muted">
            <p>© 2026 Doctor QR · Demo with dummy data</p>
            <p>Made for independent doctors and small clinics in India</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
