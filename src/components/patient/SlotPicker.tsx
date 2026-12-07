"use client";

import { useCallback, useEffect, useState } from "react";
import { CalendarX, WifiOff } from "lucide-react";
import { Banner, Button, DayTabs, Skeleton, SlotGrid, type SlotGroup } from "@/components/ui";
import { getDays, getSlots } from "@/lib/api/client";
import type { DaysResponse, SlotsResponse } from "@/lib/api/types";
import { dayTabLabel, formatDateRelative, formatTime, todayIso } from "@/lib/time";

/**
 * Day tabs + slot grid, shared by P-1 (booking) and P-4 (reschedule).
 * Handles loading, full, closed and connection-error states (PRD 14).
 */
export function SlotPicker({
  doctorCode,
  initialDate,
  excludeToken,
  hideSlot,
  value,
  onChange,
}: {
  doctorCode: string;
  initialDate?: string;
  /** For reschedule: treat the patient's own slot as free */
  excludeToken?: string;
  /** For reschedule: do not offer the current slot */
  hideSlot?: { date: string; time: string };
  value: { date: string; time: string } | null;
  onChange: (v: { date: string; time: string } | null) => void;
}) {
  const [days, setDays] = useState<DaysResponse | null>(null);
  const [date, setDate] = useState<string>(initialDate ?? todayIso());
  const [slots, setSlots] = useState<SlotsResponse | null>(null);
  const [error, setError] = useState(false);

  const loadDays = useCallback(async () => {
    setError(false);
    try {
      setDays(await getDays(doctorCode));
    } catch {
      setError(true);
    }
  }, [doctorCode]);

  useEffect(() => {
    loadDays();
  }, [loadDays]);

  useEffect(() => {
    let live = true;
    setSlots(null);
    getSlots(doctorCode, date, excludeToken)
      .then((s) => live && setSlots(s))
      .catch(() => live && setError(true));
    return () => {
      live = false;
    };
  }, [doctorCode, date, excludeToken]);

  if (error) {
    return (
      <div className="flex flex-col gap-4 py-4">
        <Banner tone="warning">No connection. Check your internet and try again.</Banner>
        <div className="px-4">
          <Button variant="secondary" onClick={() => location.reload()}>
            <WifiOff aria-hidden className="size-5" /> Try again
          </Button>
        </div>
      </div>
    );
  }

  const visible = (slots?.slots ?? []).filter((s) => !(hideSlot && hideSlot.date === date && hideSlot.time === s.time));
  const groups: SlotGroup[] = (["morning", "afternoon", "evening"] as const).map((p) => ({
    label: p[0].toUpperCase() + p.slice(1),
    slots: visible.filter((s) => s.period === p).map((s) => formatTime(s.time)),
  }));
  const timeByLabel = new Map(visible.map((s) => [formatTime(s.time), s.time]));
  const selectedLabel = value && value.date === date ? formatTime(value.time) : null;
  const dayInfo = days?.days.find((d) => d.date === date);
  const next = days?.days.find((d) => d.status === "open" && d.date !== date)?.date ?? null;

  return (
    <div className="flex flex-col">
      {days ? (
        <DayTabs
          value={date}
          onChange={(d) => setDate(d)}
          days={days.days.map((d) => ({
            id: d.date,
            label: dayTabLabel(d.date),
            availability: d.status === "open" ? `${d.openCount} open` : d.status === "full" ? "Full" : "Closed",
          }))}
        />
      ) : (
        <div className="flex gap-2 border-b border-rule px-4 py-2">
          {Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-12 w-20" />)}
        </div>
      )}

      <div className="px-4 pt-4">
        {!slots ? (
          <div className="flex flex-col gap-3" aria-label="Loading times">
            <Skeleton className="h-5 w-24" />
            <div className="grid grid-cols-3 gap-2">
              {Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-12" />)}
            </div>
          </div>
        ) : visible.length === 0 ? (
          <div className="flex flex-col items-start gap-3 py-2">
            <CalendarX aria-hidden className="size-8 text-ink-muted" />
            <p className="text-body font-semibold">
              {dayInfo?.status === "closed"
                ? `The clinic is closed ${date === todayIso() ? "today" : "on this day"}.`
                : `Fully booked ${date === todayIso() ? "today" : "on this day"}.`}
            </p>
            {next ? (
              <Button variant="secondary" onClick={() => setDate(next)}>
                See times for {formatDateRelative(next)}
              </Button>
            ) : (
              <p className="text-body text-ink-muted">There are no open times in the next 7 days. Please call the clinic.</p>
            )}
          </div>
        ) : (
          <SlotGrid
            label="Pick a time"
            groups={groups}
            value={selectedLabel}
            onChange={(label) => onChange({ date, time: timeByLabel.get(label)! })}
          />
        )}
      </div>
    </div>
  );
}
