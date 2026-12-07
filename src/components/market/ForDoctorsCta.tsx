"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2, QrCode, Stethoscope } from "lucide-react";
import type { ListedDoctor } from "@/lib/api/mock-data";
import WebThreads from "./WebThreads";

const POINTS = [
  "Set a daily limit. Lunch and family time stay blocked.",
  "A separate lane for emergencies, so the queue never breaks.",
  "Patients get their turn time on WhatsApp. No app to install.",
];

const initials = (name: string) =>
  name
    .replace(/^dr\.?\s+/i, "")
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");

/** Home page banner that invites doctors to register. Counts come from the live directory. */
export function ForDoctorsCta({ doctors }: { doctors: ListedDoctor[] }) {
  const router = useRouter();
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");

  const clinics = new Set(doctors.map((d) => d.clinic.name.trim().toLowerCase())).size;
  const stats = [
    { value: doctors.length, label: "Doctors" },
    { value: clinics, label: "Clinics" },
    // DEMO FIGURE: no patient data yet. Replace with the real count from the API.
    { value: "12k+", label: "Patients" },
  ];

  function submit(e: FormEvent) {
    e.preventDefault();
    const digits = phone.replace(/\D/g, "").slice(-10);
    if (!/^[6-9]\d{9}$/.test(digits)) {
      setError("Enter a 10-digit mobile number.");
      return;
    }
    router.push(`/register?phone=${digits}`);
  }

  return (
    <section aria-labelledby="for-doctors" className="w-full pt-12">
      <div className="relative overflow-hidden bg-[linear-gradient(120deg,var(--color-primary-start)_0%,#13379a_55%,var(--color-primary-end)_100%)] text-white">
        {/* Same motion as the hero, kept faint */}
        <div aria-hidden className="pointer-events-none absolute inset-0 opacity-10">
          <WebThreads
            colors={["#7fa2ff", "#FF9FFC"]}
            coreColor="#FFFFFF"
            threadCount={6}
            spread={0.18}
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
            opacity={1}
            depth={0}
            pulses={0}
            mirror
            shimmer={false}
            fade={0}
            grain={0.05}
            mouseInteraction={false}
            paused={false}
          />
        </div>
        {/* Decor: soft glow */}
        <div aria-hidden className="pointer-events-none absolute -top-24 -right-16 size-80 rounded-full bg-[#7fa2ff]/30 blur-3xl" />

        <div className="relative mx-auto grid w-full max-w-5xl gap-8 px-4 py-16 md:py-20 md:grid-cols-[1.15fr_1fr] md:items-center">
          {/* Pitch */}
          <div>
            <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-caption font-semibold tracking-wide uppercase ring-1 ring-white/20">
              <Stethoscope aria-hidden className="size-4 text-white/70" />
              For doctors and clinics
            </p>
            <h2 id="for-doctors" className="pt-3 text-title leading-tight sm:text-display">
              Your clinic, your hours.
              <span className="block text-[#b9ccff]">One QR runs the queue.</span>
            </h2>
            <ul className="flex flex-col gap-2 pt-4">
              {POINTS.map((p) => (
                <li key={p} className="flex items-start gap-2 text-body-small text-white/85">
                  <CheckCircle2 aria-hidden className="mt-0.5 size-4 shrink-0 text-white" />
                  {p}
                </li>
              ))}
            </ul>
          </div>

          {/* Action panel: form, social proof, then stats */}
          <div>
            <div className="flex items-center gap-3">
              <span className="shrink-0 text-white">
                <QrCode aria-hidden className="size-8" />
              </span>
              <div>
                <p className="text-body font-semibold">Get your booking QR</p>
                <p className="text-caption text-white/75">Free to start. Live in about 5 minutes.</p>
              </div>
            </div>

            <form onSubmit={submit} noValidate className="pt-4">
              <label htmlFor="cta-phone" className="sr-only">Your mobile number</label>
              <div className="flex items-center rounded-full bg-white p-1 ps-4 shadow-lg focus-within:ring-3 focus-within:ring-white/50">
                <span className="pe-2 text-body-small font-semibold text-ink-muted">+91</span>
                <input
                  id="cta-phone"
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel-national"
                  placeholder="Your mobile number"
                  value={phone}
                  onChange={(e) => { setPhone(e.target.value); setError(""); }}
                  aria-invalid={!!error}
                  aria-describedby={error ? "cta-phone-error" : undefined}
                  className="min-w-0 flex-1 bg-transparent py-2 text-body text-[#0f1b3d] placeholder:text-[#5a6478] focus:outline-none"
                />
                <button
                  type="submit"
                  className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full bg-primary-gradient px-4 text-body-small font-bold text-white transition hover:brightness-95 active:scale-[0.98] sm:px-5"
                >
                  Get my QR
                  <ArrowRight aria-hidden className="size-4" />
                </button>
              </div>
              <p
                id="cta-phone-error"
                role="alert"
                className="min-h-5 pt-1.5 ps-4 text-caption font-semibold text-[#ffc9c9]"
              >
                {error}
              </p>
            </form>

            {/* Social proof */}
            {doctors.length > 0 && (
              <div className="flex items-center gap-3 pt-1">
                <div className="flex -space-x-1.5">
                  {doctors.slice(0, 4).map((d) => (
                    <span
                      key={d.code}
                      title={d.name}
                      className="grid size-8 place-items-center rounded-full bg-[#dfe7ff] text-[0.65rem] tracking-tight font-bold text-primary-start ring-2 ring-[#13379a]"
                    >
                      {initials(d.name)}
                    </span>
                  ))}
                </div>
                <p className="text-caption text-white/80">
                  Join <strong className="text-white">{doctors.length} doctors</strong> already taking bookings
                </p>
              </div>
            )}

            <dl className="grid grid-cols-3 gap-8 pt-14">
              {stats.map((s) => (
                <div key={s.label} className="flex flex-col-reverse">
                  <dt className="pt-2 text-caption tracking-widest text-white/60 uppercase">{s.label}</dt>
                  <dd className="text-[2.5rem] leading-none font-extrabold tabular-nums">{s.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </div>
    </section>
  );
}
