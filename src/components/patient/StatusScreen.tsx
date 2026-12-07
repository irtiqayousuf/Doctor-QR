"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CheckCircle2, DoorOpen, Layers, MapPin, Navigation, ParkingSquare, Signpost } from "lucide-react";
import { Banner, Button, ConfirmDialog, DetailRow, TurnTicket, buttonClasses, type TicketState } from "@/components/ui";
import { cancelBooking, getBooking } from "@/lib/api/client";
import { ApiError, type Booking } from "@/lib/api/types";
import { agoLabel, formatDate, formatRange, formatTime, momentToTime, timeToMinutes } from "@/lib/time";
import { PatientShell } from "./PatientShell";
import { UnavailablePage } from "./UnavailablePage";

const POLL_MS = 20_000; // API.md 6.2
const BACKOFF = [5_000, 10_000, 20_000, 40_000];

const FINAL_LABEL: Partial<Record<Booking["status"], string>> = {
  done: "Visit done",
  no_show: "Missed",
  cancelled_by_patient: "Cancelled",
  cancelled_by_doctor: "Cancelled by the doctor",
};

/** P-3 Booking status (DESIGN 13.1), with P-5 cancel dialog. */
export function StatusScreen({ token, justBooked }: { token: string; justBooked: boolean }) {
  const [booking, setBooking] = useState<Booking | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [reconnecting, setReconnecting] = useState(false);
  const [lastOk, setLastOk] = useState<number>(Date.now());
  const [now, setNow] = useState(Date.now());
  const [change, setChange] = useState<string | null>(null);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);
  const [showConfirmed, setShowConfirmed] = useState(justBooked);
  const prevFrom = useRef<string | null>(null);
  const failures = useRef(0);

  const load = useCallback(async () => {
    try {
      const b = await getBooking(token);
      // "Moved 15 minutes later" when the estimate shifts (API.md 6.2)
      if (b.estimate && prevFrom.current) {
        const diff = timeToMinutes(momentToTime(b.estimate.from)) - timeToMinutes(momentToTime(prevFrom.current));
        if (Math.abs(diff) >= 5) {
          setChange(diff > 0 ? `Moved ${diff} minutes later` : `Moved ${-diff} minutes earlier`);
          setTimeout(() => setChange(null), 10_000);
        }
      }
      prevFrom.current = b.estimate?.from ?? null;
      setBooking(b);
      setReconnecting(false);
      setLastOk(Date.now());
      failures.current = 0;
      return true;
    } catch (e) {
      if (e instanceof ApiError && e.code === "booking_not_found") setNotFound(true);
      else setReconnecting(true);
      failures.current++;
      return false;
    }
  }, [token]);

  // Poll every 20 s while visible and active; back off on failure.
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    let stopped = false;
    const tick = async () => {
      if (stopped) return;
      if (document.visibilityState === "visible") await load();
      const wait = failures.current ? BACKOFF[Math.min(failures.current - 1, BACKOFF.length - 1)] : POLL_MS;
      timer = setTimeout(tick, wait);
    };
    tick();
    const onVis = () => document.visibilityState === "visible" && load();
    document.addEventListener("visibilitychange", onVis);
    return () => {
      stopped = true;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [load]);

  // Stop polling once final: handled by not rendering live state; keep "ago" fresh
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 15_000);
    return () => clearInterval(t);
  }, []);

  // "Booking confirmed" only on first arrival from P-2; drop ?new=1 from the URL
  useEffect(() => {
    if (justBooked) history.replaceState(null, "", `/b/${token}`);
  }, [justBooked, token]);

  if (notFound) return <UnavailablePage kind="booking_not_found" />;

  const isFinal = booking && !!FINAL_LABEL[booking.status];
  const isLate = booking?.status === "late";

  let ticket: TicketState = { kind: "loading" };
  if (booking) {
    if (isFinal) ticket = { kind: "final", status: FINAL_LABEL[booking.status]! };
    else if (booking.estimate) {
      const r = formatRange(booking.estimate.from, booking.estimate.to);
      const lastTime = new Date(lastOk);
      ticket = reconnecting
        ? { kind: "reconnecting", ...r, lastUpdated: formatTime(`${lastTime.getHours()}:${String(lastTime.getMinutes()).padStart(2, "0")}`) }
        : { kind: "live", ...r, updated: agoLabel(lastOk, now), change: change ?? undefined };
    } else if (isLate) ticket = { kind: "final", status: "Marked late. Please go to the clinic desk." };
  }

  async function doCancel() {
    setCancelling(true);
    setCancelError(null);
    try {
      const b = await cancelBooking(token);
      setBooking(b);
      setShowConfirmed(false);
      setCancelOpen(false);
    } catch (e) {
      setCancelError(
        e instanceof ApiError && e.code === "past_cutoff"
          ? "This booking can no longer be changed because the time has started."
          : "We could not cancel. Your booking is still active. Try again.",
      );
      setCancelOpen(false);
    } finally {
      setCancelling(false);
    }
  }

  const c = booking?.clinic;

  return (
    <PatientShell title={booking?.doctor.name ?? "Doctor QR"}>
      <div className="flex flex-col gap-4 px-4 pt-4">
        {showConfirmed && booking && !isFinal && (
          <p role="status" className="flex items-center gap-2 text-title-small text-green">
            <CheckCircle2 aria-hidden className="size-7" /> Booking confirmed
          </p>
        )}

        <TurnTicket
          state={ticket}
          token={booking?.tokenNumber ?? 0}
          date={booking ? `${formatDate(booking.date)}, ${formatTime(booking.slotTime)}` : ""}
          doctorName={booking?.doctor.name ?? ""}
        />

        {booking?.status === "cancelled_by_doctor" && (
          <p className="text-body">The doctor had to close this time. We are sorry for the trouble.</p>
        )}
      </div>

      {booking?.confirmationMessage === "failed" && !isFinal && (
        <div className="pt-4">
          <Banner tone="warning">
            We could not send your WhatsApp message. Save or bookmark this page to come back to your booking.
          </Banner>
        </div>
      )}
      {cancelError && (
        <div className="pt-4">
          <Banner tone="error">{cancelError}</Banner>
        </div>
      )}

      {booking && (
        <>
          {!isFinal && c?.mapUrl && (
            <div className="px-4 pt-6">
              <a href={c.mapUrl} target="_blank" rel="noopener noreferrer" className={buttonClasses("primary")}>
                <Navigation aria-hidden className="size-5" /> Get directions
              </a>
            </div>
          )}

          <h2 className="px-4 pt-8 pb-2 text-title-small">Finding the clinic</h2>
          <div className="border-t border-rule bg-paper">
            <DetailRow icon={<MapPin className="size-5" />} label="Clinic">{c!.name}, {c!.address}</DetailRow>
            {c!.floor && <DetailRow icon={<Layers className="size-5" />} label="Floor">{c!.floor}</DetailRow>}
            {c!.landmark && <DetailRow icon={<Signpost className="size-5" />} label="Landmark">{c!.landmark}</DetailRow>}
            {c!.parking && <DetailRow icon={<ParkingSquare className="size-5" />} label="Parking">{c!.parking}</DetailRow>}
            {c!.entryGate && <DetailRow icon={<DoorOpen className="size-5" />} label="Entry">{c!.entryGate}</DetailRow>}
          </div>

          <div className="px-4 pt-6">
            {isFinal ? (
              <Link href={`/d/${booking.doctor.code}`} className={buttonClasses("primary")}>Book again</Link>
            ) : booking.canChange ? (
              <div className="grid grid-cols-2 gap-2">
                <Link href={`/b/${token}/reschedule`} className={buttonClasses("secondary")}>Reschedule</Link>
                <Button variant="danger" onClick={() => setCancelOpen(true)}>Cancel booking</Button>
              </div>
            ) : (
              <p className="text-body-small text-ink-muted">This booking can no longer be changed because the time has started.</p>
            )}
          </div>
        </>
      )}

      <ConfirmDialog
        open={cancelOpen}
        onOpenChange={setCancelOpen}
        title="Cancel this booking?"
        consequence={
          booking
            ? `Your ${formatTime(booking.slotTime)} time on ${formatDate(booking.date)} will be given to someone else. You can book again later.`
            : ""
        }
        confirmLabel="Cancel booking"
        keepLabel="Keep booking"
        onConfirm={doCancel}
        loading={cancelling}
      />
    </PatientShell>
  );
}
