"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, CalendarClock } from "lucide-react";
import { Banner, Button, PhoneField, Skeleton, TextField } from "@/components/ui";
import { createBooking, getDoctor, normalisePhone } from "@/lib/api/client";
import { ApiError, type DoctorProfileResponse } from "@/lib/api/types";
import { formatDateRelative, formatTime } from "@/lib/time";
import { PatientShell } from "./PatientShell";
import { UnavailablePage } from "./UnavailablePage";

/** P-2 Confirm details (DESIGN 13.1, PRD 14). */
export function ConfirmScreen({ code, date, time }: { code: string; date: string; time: string }) {
  const router = useRouter();
  const [doc, setDoc] = useState<DoctorProfileResponse | null>(null);
  const [failure, setFailure] = useState<"doctor_unavailable" | "error" | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [errors, setErrors] = useState<{ name?: string; phone?: string }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [slotTaken, setSlotTaken] = useState(false);
  const [busy, setBusy] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);

  // API.md 5.4: one requestKey per attempt, reused on retry
  const requestKey = useMemo(() => crypto.randomUUID(), []);

  useEffect(() => {
    getDoctor(code)
      .then(setDoc)
      .catch((e) => setFailure(e instanceof ApiError && e.code === "doctor_unavailable" ? "doctor_unavailable" : "error"));
  }, [code]);

  if (failure) return <UnavailablePage kind={failure} onRetry={() => location.reload()} />;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    const next: typeof errors = {};
    if (name.trim().length < 2) next.name = "Enter the patient's name";
    if (!normalisePhone(phone)) next.phone = "Enter a 10-digit mobile number";
    setErrors(next);
    if (next.name) return nameRef.current?.focus();
    if (next.phone) return document.querySelector<HTMLInputElement>('input[type="tel"]')?.focus();

    setBusy(true);
    try {
      const b = await createBooking(code, {
        date,
        slotTime: time,
        name,
        phone,
        language: (document.documentElement.lang as "en" | "hi" | "ur") || "en",
        consentAccepted: true,
        requestKey,
      });
      router.replace(`/b/${b.token}?new=1`);
    } catch (err) {
      setBusy(false);
      const errCode = err instanceof ApiError ? err.code : "network";
      if (errCode === "slot_taken" || errCode === "day_full") setSlotTaken(true);
      else if (errCode === "phone_limit_reached")
        setFormError("This number already has 2 bookings with this doctor on this day.");
      else if (errCode === "rate_limited") setFormError("Too many attempts. Please wait a minute and try again.");
      else if (errCode === "invalid_input") setErrors({ name: "Enter the patient's name", phone: "Enter a 10-digit mobile number" });
      else setFormError("Connection lost. Tap Confirm booking again. You will not be booked twice.");
    }
  }

  const back = `/d/${code}?date=${date}`;

  return (
    <PatientShell title={doc?.doctor.name ?? "Doctor QR"}>
      <div className="px-4 pt-2">
        <Link href={back} className="inline-flex min-h-12 items-center gap-1 text-body font-semibold text-ink-blue">
          <ArrowLeft aria-hidden className="size-5 rtl:-scale-x-100" /> Back
        </Link>
      </div>

      <h1 className="px-4 pb-4 text-title">Confirm your booking</h1>

      {/* Compact doctor + chosen time */}
      <div className="flex items-center gap-3 border-y border-rule bg-paper px-4 py-3">
        <CalendarClock aria-hidden className="size-6 shrink-0 text-ink-muted" />
        <div className="flex-1">
          {doc ? <p className="text-body font-semibold">{doc.doctor.name}</p> : <Skeleton className="h-5 w-40" />}
          <p className="text-body">
            {formatDateRelative(date)}, <span className="nums ltr-island">{formatTime(time)}</span>
          </p>
        </div>
        <Link href={back} className="min-h-12 px-2 py-3 text-body font-semibold text-ink-blue underline underline-offset-4">
          Change
        </Link>
      </div>

      {slotTaken ? (
        <div className="flex flex-col gap-4 py-4">
          <Banner tone="error">That time was just taken. Please pick another time.</Banner>
          <div className="px-4">
            <Button onClick={() => router.push(back)}>Pick another time</Button>
          </div>
        </div>
      ) : (
        <form onSubmit={submit} noValidate className="flex flex-col gap-4 px-4 pt-6">
          {formError && (
            <div className="-mx-4">
              <Banner tone="error">{formError}</Banner>
            </div>
          )}
          <TextField
            ref={nameRef}
            label="Patient name"
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            error={errors.name}
            maxLength={60}
          />
          <PhoneField
            label="WhatsApp number"
            value={phone}
            onChange={setPhone}
            error={errors.phone}
            helper="We send your booking link and turn time here."
          />
          <p className="pt-2 text-body-small text-ink-muted">
            By confirming, you agree that we store the name and number to manage this visit. Read the{" "}
            <Link href="/privacy" className="text-ink-blue underline underline-offset-4">privacy notice</Link> and{" "}
            <Link href="/terms" className="text-ink-blue underline underline-offset-4">terms</Link>.
          </p>
          <Button type="submit" loading={busy}>Confirm booking</Button>
        </form>
      )}
    </PatientShell>
  );
}
