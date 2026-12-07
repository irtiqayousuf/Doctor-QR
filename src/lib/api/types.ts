/**
 * Response shapes from API.md Sections 5 and 6.
 * Dates are "YYYY-MM-DD", clinic times "HH:mm" (24h), moments ISO 8601 with offset.
 */

export interface Doctor {
  code: string;
  name: string;
  speciality: string;
  photoUrl: string | null;
}

export interface Clinic {
  name: string;
  address: string;
  mapUrl: string | null;
  landmark: string | null;
  floor: string | null;
  parking: string | null;
  entryGate: string | null;
}

export interface EmergencyContact {
  label: string;
  phone: string;
}

/** GET /doctors/{code} */
export interface DoctorProfileResponse {
  doctor: Doctor;
  clinic: Clinic;
  emergencyContacts: EmergencyContact[];
  bookingWindow: { from: string; to: string };
}

export type DayStatus = "open" | "full" | "closed";

/** GET /doctors/{code}/days */
export interface DaysResponse {
  days: { date: string; status: DayStatus; openCount: number }[];
  nextOpenDate: string | null;
}

export type Period = "morning" | "afternoon" | "evening";

/** GET /doctors/{code}/slots?date= */
export interface SlotsResponse {
  date: string;
  status: DayStatus;
  openCount: number;
  slots: { time: string; tokenNumber: number; period: Period }[];
  nextOpenDate: string | null;
}

export type BookingStatus =
  | "booked"
  | "late"
  | "done"
  | "no_show"
  | "cancelled_by_patient"
  | "cancelled_by_doctor";

/** API.md 6.1 */
export interface Booking {
  token: string;
  status: BookingStatus;
  date: string;
  slotTime: string;
  tokenNumber: number;
  patientName: string;
  language: "en" | "hi" | "ur";
  estimate: { from: string; to: string } | null;
  updatedAt: string;
  canChange: boolean;
  confirmationMessage: "pending" | "sent" | "delivered" | "failed";
  doctor: Doctor;
  clinic: Clinic;
}

/** POST /doctors/{code}/bookings */
export interface CreateBookingInput {
  date: string;
  slotTime: string;
  name: string;
  phone: string;
  language: "en" | "hi" | "ur";
  consentAccepted: boolean;
  requestKey: string;
}

/** API.md 2.4 */
export type ErrorCode =
  | "invalid_input"
  | "invalid_date"
  | "doctor_unavailable"
  | "slot_taken"
  | "day_full"
  | "phone_limit_reached"
  | "rate_limited"
  | "booking_not_found"
  | "past_cutoff"
  | "network";

export class ApiError extends Error {
  constructor(
    public code: ErrorCode,
    public fields: Record<string, string> | null = null,
  ) {
    super(code);
  }
}
