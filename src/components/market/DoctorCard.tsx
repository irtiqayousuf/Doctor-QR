"use client";

import Link from "next/link";
import { ArrowRight, BadgeCheck, Building2, Navigation, QrCode, Star } from "lucide-react";
import type { ListedDoctor } from "@/lib/api/mock-data";
import { useTodayWeekday } from "@/lib/useBrowser";
import { cn } from "@/lib/cn";

const initialsOf = (name: string) =>
  name
    .replace(/^Dr\.?\s*/i, "")
    .split(/\s+/)
    .map((p) => p[0])
    .slice(0, 2)
    .join("");

/**
 * Read order: trust (rating) → who → where → key facts → act.
 * Bottom: tinted panel with the doctor's photo overlapping its edge and the
 * main call to action, so the eye lands on "Book" last.
 */
export function DoctorCard({ doctor }: { doctor: ListedDoctor }) {
  const weekday = useTodayWeekday();
  // Until the browser knows the day, assume open (most clinics are)
  const openToday = weekday === null || !doctor.closedWeekdays.includes(weekday);

  return (
    <article className="group flex flex-col rounded-sheet border border-rule bg-paper p-4 transition-all hover:-translate-y-0.5 hover:border-ink-blue/30 hover:shadow-raised">
      {/* Trust + QR */}
      <div className="flex items-center justify-between">
        {doctor.rating ? (
          <p className="flex items-center gap-1.5 text-body-small">
            <span className="font-semibold nums">{doctor.rating.toFixed(1)}</span>
            <Star aria-hidden className="size-4 fill-token-yellow text-token-yellow" />
            <span className="text-ink-muted nums">{doctor.reviewCount} reviews</span>
            <span className="sr-only">, rated {doctor.rating} out of 5</span>
          </p>
        ) : (
          <p className="rounded-full bg-paper-shade px-2 py-0.5 text-caption font-semibold text-ink-muted">New on Doctor QR</p>
        )}
        <Link
          href={`/doctors/${doctor.code}`}
          aria-label={`Booking QR code for ${doctor.name}`}
          title="Booking QR code"
          className="-me-2 flex size-10 items-center justify-center rounded-full text-ink-muted hover:bg-paper-shade hover:text-ink-blue"
        >
          <QrCode aria-hidden className="size-5" />
        </Link>
      </div>

      {/* Who */}
      <h3 className="truncate text-title-small">
        <Link href={`/doctors/${doctor.code}`} className="hover:text-ink-blue">{doctor.name}</Link>
      </h3>
      <p className="flex items-center gap-1 text-body-small text-ink-muted">
        <BadgeCheck aria-hidden className="size-4 shrink-0 text-ink-blue" />
        <span className="truncate">{doctor.speciality}</span>
      </p>

      {/* Where */}
      <div className="mt-4 flex items-center gap-3">
        <span aria-hidden className="flex size-10 shrink-0 items-center justify-center rounded-control bg-paper-shade text-ink-blue">
          <Building2 className="size-5" />
        </span>
        <dl className="grid min-w-0 flex-1 grid-cols-[1fr_auto] gap-x-4">
          <div className="min-w-0">
            <dt className="text-caption text-ink-muted">Clinic</dt>
            <dd className="truncate text-body-small">{doctor.clinic.name}</dd>
          </div>
          <div>
            <dt className="text-caption text-ink-muted">City</dt>
            <dd className="text-body-small">{doctor.city}</dd>
          </div>
        </dl>
      </div>

      {/* Key facts */}
      <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
        {[
          { label: "Experience", value: `${doctor.experienceYears} yrs` },
          { label: "Fee", value: `₹${doctor.fee}` },
        ].map((f) => (
          <div key={f.label} className="flex flex-col-reverse rounded-control border border-rule py-2">
            <dt className="text-caption text-ink-muted">{f.label}</dt>
            <dd className="text-body-small font-semibold nums">{f.value}</dd>
          </div>
        ))}
        <div className="flex flex-col-reverse rounded-control border border-rule py-2">
          <dt className="text-caption text-ink-muted">Today</dt>
          <dd className={cn("inline-flex items-center justify-center gap-1 text-body-small font-semibold", openToday ? "text-green" : "text-ink-muted")}>
            <span aria-hidden className={cn("size-1.5 rounded-full", openToday ? "bg-green" : "bg-field-border")} />
            {openToday ? "Open" : "Closed"}
          </dd>
        </div>
      </dl>

      {/* Act: tinted panel, photo overlapping its top edge */}
      <div className="mt-8 rounded-ticket bg-[color-mix(in_srgb,var(--color-ink-blue)_7%,var(--color-paper))] px-3 pb-3">
        <div className="flex items-end justify-between gap-2">
          {doctor.photoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={doctor.photoUrl} alt="" className="-mt-6 size-14 rounded-full border-4 border-paper object-cover" />
          ) : (
            <span aria-hidden className="-mt-6 flex size-14 items-center justify-center rounded-full border-4 border-paper bg-primary-gradient text-body font-semibold text-white">
              {initialsOf(doctor.name)}
            </span>
          )}
          <div className="flex items-center gap-1 pt-2">
            {doctor.clinic.mapUrl && (
              <a
                href={doctor.clinic.mapUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-10 items-center gap-1 rounded-full px-2 text-caption font-semibold text-ink-muted hover:text-ink-blue"
              >
                <Navigation aria-hidden className="size-3.5" />
                Directions
              </a>
            )}
            <Link
              href={`/doctors/${doctor.code}`}
              className="inline-flex min-h-10 items-center rounded-full px-2 text-caption font-semibold text-ink-muted hover:text-ink-blue"
            >
              View details
            </Link>
          </div>
        </div>
        <Link
          href={`/d/${doctor.code}`}
          className="mt-2 flex min-h-11 items-center justify-between rounded-control px-1 text-body font-semibold text-ink-blue"
        >
          {openToday ? "Book a slot for today" : "Book your next slot"}
          <ArrowRight aria-hidden className="size-5 transition-transform group-hover:translate-x-1" />
        </Link>
      </div>
    </article>
  );
}
