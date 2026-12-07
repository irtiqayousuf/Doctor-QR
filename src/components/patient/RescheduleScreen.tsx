"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Banner, Button, Skeleton, StickyActionBar } from "@/components/ui";
import { getBooking, rescheduleBooking } from "@/lib/api/client";
import { ApiError, type Booking } from "@/lib/api/types";
import { formatDate, formatTime } from "@/lib/time";
import { PatientShell } from "./PatientShell";
import { SlotPicker } from "./SlotPicker";
import { UnavailablePage } from "./UnavailablePage";

/** P-4 Reschedule (DESIGN 13.1). Keeps the same booking link (FR-BOOK-13). */
export function RescheduleScreen({ token }: { token: string }) {
  const router = useRouter();
  const [booking, setBooking] = useState<Booking | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [pick, setPick] = useState<{ date: string; time: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pickerKey, setPickerKey] = useState(0);

  useEffect(() => {
    getBooking(token)
      .then(setBooking)
      .catch((e) => e instanceof ApiError && e.code === "booking_not_found" && setNotFound(true));
  }, [token]);

  if (notFound) return <UnavailablePage kind="booking_not_found" />;

  async function move() {
    if (!pick) return;
    setBusy(true);
    setError(null);
    try {
      await rescheduleBooking(token, pick.date, pick.time);
      router.replace(`/b/${token}`);
    } catch (e) {
      setBusy(false);
      const code = e instanceof ApiError ? e.code : "network";
      if (code === "slot_taken" || code === "day_full") {
        setError("That time was just taken. The list has been refreshed.");
        setPick(null);
        setPickerKey((k) => k + 1);
      } else if (code === "past_cutoff") setError("This booking can no longer be changed because the time has started.");
      else setError("Connection lost. Your booking has not changed. Try again.");
    }
  }

  const locked = booking && !booking.canChange;

  return (
    <PatientShell
      title={booking?.doctor.name ?? "Doctor QR"}
      actionBar={
        pick &&
        !locked && (
          <StickyActionBar>
            <Button onClick={move} loading={busy}>Move to {formatTime(pick.time)}</Button>
          </StickyActionBar>
        )
      }
    >
      <div className="px-4 pt-2">
        <Link href={`/b/${token}`} className="inline-flex min-h-12 items-center gap-1 text-body font-semibold text-ink-blue">
          <ArrowLeft aria-hidden className="size-5 rtl:-scale-x-100" /> Back
        </Link>
      </div>
      <h1 className="px-4 pb-2 text-title">Choose a new time</h1>

      <div className="border-y border-rule bg-paper px-4 py-3 text-body">
        {booking ? (
          <>
            Now: <span className="font-semibold">{formatDate(booking.date)}, <span className="nums ltr-island">{formatTime(booking.slotTime)}</span></span>
            {" · "}Token <span className="nums">{booking.tokenNumber}</span>
          </>
        ) : (
          <Skeleton className="h-5 w-56" />
        )}
      </div>

      {error && (
        <div className="pt-4">
          <Banner tone="error">{error}</Banner>
        </div>
      )}

      {locked ? (
        <p className="px-4 pt-6 text-body">This booking can no longer be changed because the time has started.</p>
      ) : booking ? (
        <div className="pt-4">
          <SlotPicker
            key={pickerKey}
            doctorCode={booking.doctor.code}
            initialDate={booking.date}
            excludeToken={token}
            hideSlot={{ date: booking.date, time: booking.slotTime }}
            value={pick}
            onChange={setPick}
          />
          <p className="px-4 pt-4 text-body-small text-ink-muted">If you do not pick a new time, your current booking stays.</p>
        </div>
      ) : null}
      <div className="h-6" />
    </PatientShell>
  );
}
