"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { CalendarCheck, ChevronDown, QrCode, Search } from "lucide-react";
import { DoctorCard } from "@/components/market/DoctorCard";
import { ForDoctorsCta } from "@/components/market/ForDoctorsCta";
import { MarketShell } from "@/components/market/MarketShell";
import { SearchBar } from "@/components/market/SearchBar";
import { SpecialtyRow } from "@/components/market/SpecialtyRow";
import { StickySearch } from "@/components/market/StickySearch";
import WebThreads from "@/components/market/WebThreads";
import { REG_KEY, doctorsFromRaw } from "@/lib/api/doctors";
import { useStored } from "@/lib/useBrowser";

/** 4 rows of 3 on desktop. */
const PAGE = 12;

/** Marketplace home: hero search, specialties, doctors (load more), doctor sign-up, how it works. */
export default function Home() {
  const raw = useStored(REG_KEY);
  const doctors = useMemo(() => doctorsFromRaw(raw), [raw]);
  const [shown, setShown] = useState(PAGE);

  // Show the sticky search once the hero search has scrolled out of view
  const heroSearch = useRef<HTMLDivElement>(null);
  const [stuck, setStuck] = useState(false);
  useEffect(() => {
    const el = heroSearch.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setStuck(!e.isIntersecting && e.boundingClientRect.top < 0));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <MarketShell overlayNav>
      <StickySearch visible={stuck} />
      {/* Hero */}
      <section className="relative flex min-h-[540px] items-center overflow-hidden bg-[linear-gradient(180deg,#efeaff_0%,#f7f2ff_45%,var(--color-canvas)_100%)] text-ink">
        {/* Animated background behind the search */}
        <div aria-hidden className="absolute inset-0">
          <WebThreads
            colors={["#5227FF", "#FF9FFC"]}
            coreColor="#FFFFFF"
            threadCount={6}
            spread={0.18}
            lightMode
            speed={0.2}
            frequency={5}
            taper={1}
            position={0.5}
            pinch={0.5}
            nodes={1}
            angle={0}
            glow={0.02}
            falloff={0.6}
            thickness={1.1}
            brightness={0.6}
            opacity={0.45}
            depth={0}
            pulses={0}
            mirror
            shimmer={false}
            fade={0}
            grain={0.05}
            intro
            mouseInteraction
            mouseStrength={0.5}
            pulseOnClick
            paused={false}
          />
        </div>
        <div className="relative mx-auto w-full max-w-3xl px-4 pt-16 pb-16 text-center">
          <h1 className="text-display">Find a doctor. Book your turn.</h1>
          <p className="pt-2 pb-8 text-body text-ink-muted">
            Search by doctor, specialty or clinic, pick a time and skip the waiting room queue.
          </p>
          <div ref={heroSearch} className="text-start">
            <SearchBar />
          </div>
        </div>
      </section>

      {/* Specialties */}
      <section className="relative mx-auto w-full max-w-5xl px-4 -mt-8">
        <h2 className="pb-3 text-title-small">Browse by specialty</h2>
        <SpecialtyRow />
      </section>

      {/* Doctors */}
      <section className="mx-auto w-full max-w-5xl px-4 pt-8">
        <div className="flex items-baseline justify-between pb-3">
          <h2 className="text-title-small">Doctors on Doctor QR</h2>
          <Link href="/doctors" className="text-body font-semibold text-ink-blue">See all</Link>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {doctors.slice(0, shown).map((d) => (
            <DoctorCard key={d.code} doctor={d} />
          ))}
        </div>
        {shown < doctors.length && (
          <div className="flex justify-center pt-6">
            <button
              type="button"
              onClick={() => setShown((n) => n + PAGE)}
              className="inline-flex min-h-12 items-center gap-2 rounded-full border border-rule bg-transparent px-6 text-body-small font-semibold text-ink hover:border-ink-blue hover:text-ink-blue"
            >
              Load more doctors
              <ChevronDown aria-hidden className="size-4" />
            </button>
          </div>
        )}
      </section>

      {/* For doctors */}
      <ForDoctorsCta doctors={doctors} />
      {/* How it works */}
      <section id="how-it-works" className="mx-auto w-full max-w-5xl scroll-mt-20 px-4 pt-16 pb-16">
        <div className="mx-auto max-w-xl pb-12 text-center">
          <p className="text-caption font-semibold tracking-widest text-ink-blue uppercase">How it works</p>
          <h2 className="pt-2 text-title">From scan to seat in three steps</h2>
          <p className="pt-2 text-body text-ink-muted">No app, no account, no guessing when your turn will come.</p>
        </div>

        <ol className="relative grid gap-12 md:grid-cols-3 md:gap-8">
          {/* Dashed connectors between the steps (desktop): first arcs up, second arcs down */}
          {[
            { left: "left-[22%]", d: "M4 34 C 60 -6, 140 -6, 196 30" },
            { left: "left-[55.5%]", d: "M4 10 C 60 50, 140 50, 196 14" },
          ].map(({ left, d }) => (
            <svg
              key={left}
              aria-hidden
              viewBox="0 0 210 44"
              className={`pointer-events-none absolute top-6 hidden h-11 w-[22%] text-ink-blue/50 md:block ${left}`}
            >
              <path d={d} fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="6 7" strokeLinecap="round" />
              <path d={d.includes("-6") ? "M188 22 L197 31 L185 34" : "M186 8 L197 13 L189 22"} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          ))}

          {[
            { icon: Search, title: "Find your doctor", text: "Search by name, specialty or city, or simply scan the QR code at the clinic." },
            { icon: CalendarCheck, title: "Pick a time", text: "Choose a free slot for today or the week ahead. Just your name and phone." },
            { icon: QrCode, title: "Know your turn", text: "Get your estimated turn time on WhatsApp, updated live as the queue moves." },
          ].map(({ icon: Icon, title, text }, i) => (
            <li key={title} className="relative flex flex-col items-center text-center">
              <div className="relative">
                <span className="flex size-16 items-center justify-center rounded-ticket bg-primary-gradient text-white shadow-[0_10px_24px_-8px_rgb(47_95_209/0.6)]">
                  <Icon aria-hidden className="size-7" />
                </span>
                <span className="absolute -top-2 -right-2 flex size-6 items-center justify-center rounded-full bg-token-yellow text-caption font-bold text-on-token ring-4 ring-canvas">
                  {i + 1}
                </span>
              </div>
              <h3 className="pt-5 text-title-small">{title}</h3>
              <p className="max-w-64 pt-1.5 text-body-small text-ink-muted">{text}</p>
            </li>
          ))}
        </ol>
      </section>

    </MarketShell>
  );
}
