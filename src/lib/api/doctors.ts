"use client";

/**
 * MOCK DOCTOR DIRECTORY. Demo doctors plus doctors who registered in this
 * browser (kept in localStorage). Later: GET /doctors?q=&city= and POST /doctors.
 */

import { ApiError } from "./types";
import { seedDoctors, type ListedDoctor, type Session } from "./mock-data";

export const REG_KEY = "dq-mock-doctors";
export const SESSION_KEY = "dq-mock-doctor-session";

const delay = (ms = 300) => new Promise((r) => setTimeout(r, ms));

function loadRegistered(): ListedDoctor[] {
  if (typeof localStorage === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(REG_KEY) ?? "[]");
  } catch {
    return [];
  }
}

/** Synchronous lookup, used by the booking mock. */
export function findDoctorSync(code: string): ListedDoctor | null {
  return [...seedDoctors, ...loadRegistered()].find((d) => d.code === code) ?? null;
}

export function allDoctorsSync(): ListedDoctor[] {
  return [...loadRegistered(), ...seedDoctors];
}

/** Registered doctors from a raw localStorage value, then the demo doctors. */
export function doctorsFromRaw(raw: string | null): ListedDoctor[] {
  try {
    return [...(JSON.parse(raw ?? "[]") as ListedDoctor[]), ...seedDoctors];
  } catch {
    return seedDoctors;
  }
}

export async function searchDoctors(q: string, city: string, maxFee = 0): Promise<ListedDoctor[]> {
  await delay();
  const words = q.toLowerCase().trim().split(/\s+/).filter(Boolean);
  return allDoctorsSync().filter((d) => {
    if (city && d.city !== city) return false;
    if (maxFee && d.fee > maxFee) return false;
    const hay = `${d.name} ${d.speciality} ${d.clinic.name} ${d.clinic.address}`.toLowerCase();
    return words.every((w) => hay.includes(w));
  });
}

export async function getListedDoctor(code: string): Promise<ListedDoctor> {
  await delay();
  const d = findDoctorSync(code);
  if (!d) throw new ApiError("doctor_unavailable");
  return d;
}

export interface RegisterDoctorInput {
  name: string;
  phone: string;
  speciality: string;
  city: string;
  experienceYears: number;
  fee: number;
  clinicName: string;
  clinicAddress: string;
  sessions: Session[];
  openWeekdays: boolean[]; // index 0 = Monday
}

function newCode(): string {
  const chars = "abcdefghjkmnpqrstuvwxyz23456789";
  const a = crypto.getRandomValues(new Uint8Array(8));
  return Array.from(a, (b) => chars[b % chars.length]).join("");
}

export async function registerDoctor(input: RegisterDoctorInput): Promise<ListedDoctor> {
  await delay(600);
  const list = loadRegistered();
  if (list.some((d) => d.phone === input.phone)) throw new ApiError("invalid_input", { phone: "already_registered" });
  const name = input.name.trim();
  const doctor: ListedDoctor = {
    code: newCode(),
    name: /^dr\.?\s/i.test(name) ? name : `Dr. ${name}`,
    speciality: input.speciality,
    photoUrl: null,
    city: input.city,
    fee: input.fee,
    experienceYears: input.experienceYears,
    languages: ["English"],
    about: "",
    clinic: {
      name: input.clinicName.trim(),
      address: input.clinicAddress.trim(),
      mapUrl: `https://maps.google.com/?q=${encodeURIComponent(input.clinicAddress.trim())}`,
      landmark: null,
      floor: null,
      parking: null,
      entryGate: null,
    },
    sessions: input.sessions,
    closedWeekdays: input.openWeekdays.flatMap((open, i) => (open ? [] : [i + 1])),
    phone: input.phone,
  };
  localStorage.setItem(REG_KEY, JSON.stringify([...list, doctor]));
  localStorage.setItem(SESSION_KEY, doctor.code);
  return doctor;
}

/** Mock sign-in: a registered phone number is enough. No password or OTP yet. */
export async function loginDoctor(phone: string): Promise<ListedDoctor> {
  await delay(500);
  const d = loadRegistered().find((x) => x.phone === phone);
  if (!d) throw new ApiError("invalid_input", { phone: "not_registered" });
  localStorage.setItem(SESSION_KEY, d.code);
  return d;
}

export function currentDoctorCode(): string | null {
  return typeof localStorage === "undefined" ? null : localStorage.getItem(SESSION_KEY);
}

export function logoutDoctor() {
  localStorage.removeItem(SESSION_KEY);
}
