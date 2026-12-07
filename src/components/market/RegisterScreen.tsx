"use client";

import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId } from "react";
import { AlertCircle } from "lucide-react";
import { Banner, Button, PhoneField, TextField, WeekdaySelector } from "@/components/ui";
import { normalisePhone } from "@/lib/api/client";
import { registerDoctor } from "@/lib/api/doctors";
import { CITIES, SPECIALITIES } from "@/lib/api/mock-data";
import { ApiError } from "@/lib/api/types";
import { cn } from "@/lib/cn";
import { MarketShell } from "./MarketShell";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/** Native select styled like TextField. */
function SelectField({
  label,
  value,
  onChange,
  options,
  error,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: string[];
  error?: string;
}) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-body font-semibold">{label}</label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={!!error || undefined}
        className={cn(
          "min-h-12 rounded-control border bg-paper px-3 text-body",
          error ? "border-2 border-red" : "border-field-border",
        )}
      >
        <option value="">Choose…</option>
        {options.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
      {error && (
        <p className="flex items-center gap-1 text-body-small text-red">
          <AlertCircle aria-hidden className="size-4" />
          {error}
        </p>
      )}
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="flex flex-col gap-4 border-t border-rule px-4 py-6 first:border-t-0">
      <legend className="float-left w-full pb-0 text-title-small">{title}</legend>
      {children}
    </fieldset>
  );
}

export function RegisterScreen() {
  const router = useRouter();
  const [f, setF] = useState({
    name: "",
    phone: "",
    speciality: "",
    city: "",
    experienceYears: "",
    fee: "",
    clinicName: "",
    clinicAddress: "",
    morningFrom: "10:00",
    morningTo: "13:00",
    eveningOn: true,
    eveningFrom: "17:00",
    eveningTo: "19:00",
  });
  const [open, setOpen] = useState([true, true, true, true, true, true, false]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  // Prefill the phone passed from the home page banner
  useEffect(() => {
    const p = new URLSearchParams(window.location.search).get("phone");
    if (p && /^\d{10}$/.test(p)) setF((prev) => ({ ...prev, phone: p }));
  }, []);

  const set = (k: keyof typeof f) => (v: string | boolean) => setF((p) => ({ ...p, [k]: v }));

  async function submit(e: FormEvent) {
    e.preventDefault();
    const err: Record<string, string> = {};
    if (f.name.trim().length < 2) err.name = "Enter your full name.";
    const phone = normalisePhone(f.phone);
    if (!phone) err.phone = "Enter a 10-digit mobile number.";
    if (!f.speciality) err.speciality = "Choose your specialty.";
    if (!f.city) err.city = "Choose your city.";
    if (!/^\d{1,2}$/.test(f.experienceYears)) err.experienceYears = "Enter years, for example 5.";
    if (!/^\d{1,5}$/.test(f.fee)) err.fee = "Enter the fee in rupees, for example 300.";
    if (f.clinicName.trim().length < 2) err.clinicName = "Enter the clinic name.";
    if (f.clinicAddress.trim().length < 5) err.clinicAddress = "Enter the area and city.";
    if (f.morningFrom >= f.morningTo) err.morning = "End time must be after start time.";
    if (f.eveningOn && f.eveningFrom >= f.eveningTo) err.evening = "End time must be after start time.";
    if (f.eveningOn && f.eveningFrom < f.morningTo) err.evening = "Second session must start after the first ends.";
    if (!open.some(Boolean)) err.days = "Choose at least one day.";
    setErrors(err);
    if (Object.keys(err).length) return;

    setBusy(true);
    setFailed(false);
    try {
      const doc = await registerDoctor({
        name: f.name,
        phone: phone!,
        speciality: f.speciality,
        city: f.city,
        experienceYears: Number(f.experienceYears),
        fee: Number(f.fee),
        clinicName: f.clinicName,
        clinicAddress: f.clinicAddress,
        sessions: [
          { from: f.morningFrom, to: f.morningTo },
          ...(f.eveningOn ? [{ from: f.eveningFrom, to: f.eveningTo }] : []),
        ],
        openWeekdays: open,
      });
      router.push(`/doctors/${doc.code}?welcome=1`);
    } catch (ex) {
      if (ex instanceof ApiError && ex.fields?.phone === "already_registered") {
        setErrors({ phone: "This number is already registered. Log in instead." });
      } else {
        setFailed(true);
      }
      setBusy(false);
    }
  }

  const timeInput = "min-h-12 rounded-control border border-field-border bg-paper px-3 text-body nums";

  return (
    <MarketShell>
      <div className="mx-auto w-full max-w-doctor px-4 pt-6 pb-12">
        <h1 className="text-title">Register as a doctor</h1>
        <p className="pb-6 text-body text-ink-muted">
          Takes about 3 minutes. Your profile goes live straight away with your own booking QR code.
        </p>

        <form noValidate onSubmit={submit} className="rounded-ticket border border-rule bg-paper">
          {failed && <Banner tone="error">Could not register. Check your connection and try again.</Banner>}

          <Section title="About you">
            <TextField label="Full name" value={f.name} onChange={(e) => set("name")(e.target.value)} error={errors.name} autoComplete="name" helper="We add “Dr.” in front." />
            <PhoneField label="Mobile number" value={f.phone} onChange={set("phone")} error={errors.phone} helper="You log in with this number. Patients never see it." />
            <SelectField label="Specialty" value={f.speciality} onChange={set("speciality")} options={SPECIALITIES} error={errors.speciality} />
            <TextField label="Years of experience" inputMode="numeric" value={f.experienceYears} onChange={(e) => set("experienceYears")(e.target.value.replace(/\D/g, ""))} error={errors.experienceYears} />
          </Section>

          <Section title="Your clinic">
            <TextField label="Clinic name" value={f.clinicName} onChange={(e) => set("clinicName")(e.target.value)} error={errors.clinicName} />
            <TextField label="Address" value={f.clinicAddress} onChange={(e) => set("clinicAddress")(e.target.value)} error={errors.clinicAddress} helper="Area and city, for example Lal Chowk, Srinagar." />
            <SelectField label="City" value={f.city} onChange={set("city")} options={CITIES} error={errors.city} />
            <TextField label="Consultation fee (₹)" inputMode="numeric" value={f.fee} onChange={(e) => set("fee")(e.target.value.replace(/\D/g, ""))} error={errors.fee} />
          </Section>

          <Section title="Working hours">
            <WeekdaySelector label="Open on" days={WEEKDAYS} value={open} onChange={setOpen} />
            {errors.days && <p className="text-body-small text-red">{errors.days}</p>}

            <div className="flex flex-col gap-1">
              <span className="text-body font-semibold">First session</span>
              <div className="flex items-center gap-2">
                <input type="time" aria-label="First session start" value={f.morningFrom} onChange={(e) => set("morningFrom")(e.target.value)} className={timeInput} />
                <span>to</span>
                <input type="time" aria-label="First session end" value={f.morningTo} onChange={(e) => set("morningTo")(e.target.value)} className={timeInput} />
              </div>
              {errors.morning && <p className="text-body-small text-red">{errors.morning}</p>}
            </div>

            <label className="flex min-h-12 items-center gap-3">
              <input type="checkbox" checked={f.eveningOn} onChange={(e) => set("eveningOn")(e.target.checked)} className="size-5 accent-ink-blue" />
              <span className="text-body">I also have a second session</span>
            </label>
            {f.eveningOn && (
              <div className="flex flex-col gap-1">
                <span className="text-body font-semibold">Second session</span>
                <div className="flex items-center gap-2">
                  <input type="time" aria-label="Second session start" value={f.eveningFrom} onChange={(e) => set("eveningFrom")(e.target.value)} className={timeInput} />
                  <span>to</span>
                  <input type="time" aria-label="Second session end" value={f.eveningTo} onChange={(e) => set("eveningTo")(e.target.value)} className={timeInput} />
                </div>
                {errors.evening && <p className="text-body-small text-red">{errors.evening}</p>}
              </div>
            )}
            <p className="text-body-small text-ink-muted">Patients book 10-minute slots inside these hours.</p>
          </Section>

          <div className="border-t border-rule p-4">
            <Button type="submit" loading={busy}>Create my profile</Button>
            <p className="pt-3 text-center text-body-small text-ink-muted">
              Already registered? <Link href="/login" className="text-ink-blue underline underline-offset-4">Log in</Link>
            </p>
          </div>
        </form>
      </div>
    </MarketShell>
  );
}
