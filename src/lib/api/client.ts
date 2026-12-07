"use client";

/**
 * MOCK API CLIENT. Same functions and shapes as API.md Sections 5 and 6.
 * Each function will later become a fetch() to /api/v1/...; pages do not change.
 * Bookings are kept in localStorage so the flow works end to end in one browser.
 */

import { addDays, isoWeekday, minutesToTime, nowMinutes, timeToMinutes, todayIso } from "@/lib/time";
import { DEMO_BOOKING_TOKEN, SLOT_MINUTES, demoEmergencyContacts, seedDoctors, type ListedDoctor } from "./mock-data";
import { findDoctorSync } from "./doctors";
import {
  ApiError,
  type Booking,
  type CreateBookingInput,
  type DayStatus,
  type DaysResponse,
  type DoctorProfileResponse,
  type Period,
  type SlotsResponse,
} from "./types";

const STORE_KEY = "dq-mock-bookings";
const WINDOW_DAYS = 7; // today + 6 (PRD A-4)

/* ---------- helpers ---------- */

const delay = (ms = 450) => new Promise((r) => setTimeout(r, ms));

function assertDoctor(code: string): ListedDoctor {
  const d = findDoctorSync(code);
  if (!d) throw new ApiError("doctor_unavailable");
  return d;
}

/** Public doctor and clinic shapes, as stored on a booking. */
function publicDoctor(d: ListedDoctor) {
  return { code: d.code, name: d.name, speciality: d.speciality, photoUrl: d.photoUrl };
}

function windowDates(): string[] {
  const t = todayIso();
  return Array.from({ length: WINDOW_DAYS }, (_, i) => addDays(t, i));
}

/** Deterministic "already booked by others" pattern per date, so it looks real. */
function takenByOthers(date: string, time: string): boolean {
  let h = 0;
  for (const c of date + time) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h % 10 < 4; // about 40% taken
}

function allSlotsFor(doc: ListedDoctor): { time: string; tokenNumber: number }[] {
  const out: { time: string; tokenNumber: number }[] = [];
  let token = 1;
  for (const s of doc.sessions) {
    for (let m = timeToMinutes(s.from); m < timeToMinutes(s.to); m += SLOT_MINUTES) {
      out.push({ time: minutesToTime(m), tokenNumber: token++ });
    }
  }
  return out;
}

function periodOf(time: string): Period {
  const m = timeToMinutes(time);
  if (m < 12 * 60) return "morning";
  if (m < 17 * 60) return "afternoon";
  return "evening";
}

function loadStore(): Record<string, Booking & { phone: string }> {
  try {
    return JSON.parse(localStorage.getItem(STORE_KEY) ?? "{}");
  } catch {
    return {};
  }
}
function saveStore(s: Record<string, Booking & { phone: string }>) {
  localStorage.setItem(STORE_KEY, JSON.stringify(s));
}

function activeBookingsOn(code: string, date: string) {
  return Object.values(loadStore()).filter(
    (b) => b.doctor.code === code && b.date === date && (b.status === "booked" || b.status === "late"),
  );
}

function dayIsFull(date: string): boolean {
  // Demo: the day after tomorrow is fully booked, to show the "Full" state.
  return date === addDays(todayIso(), 2);
}

function openSlots(doc: ListedDoctor, date: string, excludeToken?: string) {
  if (doc.closedWeekdays.includes(isoWeekday(date)) || dayIsFull(date)) return [];
  const mine = new Set(activeBookingsOn(doc.code, date).filter((b) => b.token !== excludeToken).map((b) => b.slotTime));
  const isToday = date === todayIso();
  const now = nowMinutes();
  return allSlotsFor(doc).filter(
    (s) => !takenByOthers(doc.code + date, s.time) && !mine.has(s.time) && (!isToday || timeToMinutes(s.time) > now),
  );
}

function statusOf(doc: ListedDoctor, date: string): { status: DayStatus; openCount: number } {
  if (doc.closedWeekdays.includes(isoWeekday(date))) return { status: "closed", openCount: 0 };
  const n = openSlots(doc, date).length;
  return n > 0 ? { status: "open", openCount: n } : { status: "full", openCount: 0 };
}

function randomToken(): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  const a = crypto.getRandomValues(new Uint8Array(32));
  return Array.from(a, (b) => chars[b % chars.length]).join("");
}

/** FR-TURN-02/03: later of slot start and now + waiting × slot length, ±10 min, rounded to 5. */
function estimateFor(b: Pick<Booking, "date" | "slotTime" | "tokenNumber">) {
  // Mock: on today, the doctor is assumed to be running about on time,
  // so the estimate never falls before "now + 5 minutes".
  let center = timeToMinutes(b.slotTime);
  if (b.date === todayIso()) center = Math.max(center, nowMinutes() + 5);
  const round5 = (m: number) => Math.round(m / 5) * 5;
  let from = round5(center - 10);
  const to = round5(center + 10);
  if (b.date === todayIso()) from = Math.max(from, round5(nowMinutes() + 2));
  const at = (m: number) => `${b.date}T${minutesToTime(m)}:00+05:30`;
  return { from: at(from), to: at(Math.max(to, from + 10)) };
}

function present(b: Booking & { phone?: string }): Booking {
  // Never expose the phone (API.md 6.1)
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { phone, ...rest } = b;
  const active = rest.status === "booked" || rest.status === "late";
  const slotStarted =
    rest.date < todayIso() || (rest.date === todayIso() && timeToMinutes(rest.slotTime) <= nowMinutes());
  return {
    ...rest,
    estimate: rest.status === "booked" ? estimateFor(rest) : null,
    canChange: active && !slotStarted,
    updatedAt: new Date().toISOString(),
  };
}

function seedDemoBooking() {
  const store = loadStore();
  if (store[DEMO_BOOKING_TOKEN]) return;
  const doc = seedDoctors[0];
  const date = addDays(todayIso(), 1);
  const slot = allSlotsFor(doc)[4];
  store[DEMO_BOOKING_TOKEN] = {
    token: DEMO_BOOKING_TOKEN,
    status: "booked",
    date,
    slotTime: slot.time,
    tokenNumber: slot.tokenNumber,
    patientName: "Test Patient",
    language: "en",
    estimate: null,
    updatedAt: new Date().toISOString(),
    canChange: true,
    confirmationMessage: "sent",
    doctor: publicDoctor(doc),
    clinic: doc.clinic,
    phone: "9000000001",
  };
  saveStore(store);
}

/* ---------- public API (API.md Section 5) ---------- */

export async function getDoctor(code: string): Promise<DoctorProfileResponse> {
  await delay();
  const doc = assertDoctor(code);
  const dates = windowDates();
  return {
    doctor: publicDoctor(doc),
    clinic: doc.clinic,
    emergencyContacts: demoEmergencyContacts,
    bookingWindow: { from: dates[0], to: dates[dates.length - 1] },
  };
}

export async function getDays(code: string): Promise<DaysResponse> {
  await delay(250);
  const doc = assertDoctor(code);
  const days = windowDates().map((date) => ({ date, ...statusOf(doc, date) }));
  return { days, nextOpenDate: days.find((d) => d.status === "open")?.date ?? null };
}

export async function getSlots(code: string, date: string, excludeToken?: string): Promise<SlotsResponse> {
  await delay(300);
  const doc = assertDoctor(code);
  if (!windowDates().includes(date)) throw new ApiError("invalid_date");
  const slots = openSlots(doc, date, excludeToken).map((s) => ({ ...s, period: periodOf(s.time) }));
  const { status } = statusOf(doc, date);
  const next = windowDates().find((d) => statusOf(doc, d).status === "open") ?? null;
  return { date, status: slots.length ? "open" : status, openCount: slots.length, slots, nextOpenDate: next };
}

/** Normalises 10 digits with or without +91, 91 or 0 (API.md 5.4). */
export function normalisePhone(raw: string): string | null {
  let d = raw.replace(/\D/g, "");
  if (d.length === 12 && d.startsWith("91")) d = d.slice(2);
  if (d.length === 11 && d.startsWith("0")) d = d.slice(1);
  return /^[6-9]\d{9}$/.test(d) ? d : null;
}

export async function createBooking(code: string, input: CreateBookingInput): Promise<Booking> {
  await delay(700);
  const doc = assertDoctor(code);
  const store = loadStore();

  // Same requestKey → same booking (idempotent retry)
  const existing = Object.values(store).find((b) => (b as unknown as { requestKey?: string }).requestKey === input.requestKey);
  if (existing) return present(existing);

  const fields: Record<string, string> = {};
  const name = input.name.trim();
  if (name.length < 2) fields.name = "too_short";
  if (name.length > 60) fields.name = "too_long";
  const phone = normalisePhone(input.phone);
  if (!phone) fields.phone = "invalid_phone";
  if (!input.consentAccepted) fields.consentAccepted = "required";
  if (Object.keys(fields).length) throw new ApiError("invalid_input", fields);

  const slot = openSlots(doc, input.date).find((s) => s.time === input.slotTime);
  if (!slot) throw new ApiError("slot_taken");

  const samePhone = activeBookingsOn(code, input.date).filter((b) => b.phone === phone);
  if (samePhone.length >= 2) throw new ApiError("phone_limit_reached");

  const token = randomToken();
  const booking = {
    token,
    status: "booked" as const,
    date: input.date,
    slotTime: slot.time,
    tokenNumber: slot.tokenNumber,
    patientName: name,
    language: input.language,
    estimate: null,
    updatedAt: new Date().toISOString(),
    canChange: true,
    // Demo: phone ending in 0000 simulates a failed WhatsApp message (FR-MSG-05)
    confirmationMessage: phone!.endsWith("0000") ? ("failed" as const) : ("sent" as const),
    doctor: publicDoctor(doc),
    clinic: doc.clinic,
    phone: phone!,
    requestKey: input.requestKey,
  };
  store[token] = booking;
  saveStore(store);
  return present(booking);
}

/* ---------- booking by token (API.md Section 6) ---------- */

export async function getBooking(token: string): Promise<Booking> {
  await delay(300);
  seedDemoBooking();
  const b = loadStore()[token];
  if (!b) throw new ApiError("booking_not_found");
  return present(b);
}

export async function rescheduleBooking(token: string, date: string, slotTime: string): Promise<Booking> {
  await delay(600);
  const store = loadStore();
  const b = store[token];
  if (!b) throw new ApiError("booking_not_found");
  if (!present(b).canChange) throw new ApiError("past_cutoff");
  const doc = assertDoctor(b.doctor.code);
  const slot = openSlots(doc, date, token).find((s) => s.time === slotTime);
  if (!slot) throw new ApiError("slot_taken");
  store[token] = { ...b, date, slotTime: slot.time, tokenNumber: slot.tokenNumber };
  saveStore(store);
  return present(store[token]);
}

export async function cancelBooking(token: string): Promise<Booking> {
  await delay(600);
  const store = loadStore();
  const b = store[token];
  if (!b) throw new ApiError("booking_not_found");
  if (b.status === "cancelled_by_patient") return present(b);
  if (!present(b).canChange) throw new ApiError("past_cutoff");
  store[token] = { ...b, status: "cancelled_by_patient" };
  saveStore(store);
  return present(store[token]);
}

/** Dev helper for the demo: clears stored bookings. */
export function resetMockData() {
  localStorage.removeItem(STORE_KEY);
}
