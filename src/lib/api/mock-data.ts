import type { Clinic, Doctor, EmergencyContact } from "./types";

/**
 * DUMMY DATA ONLY. Obviously fake doctors, clinics and patients (AGENTS.md rule 5).
 * Replace with real API calls in client.ts when the backend exists.
 */

export interface Session {
  from: string;
  to: string;
}

/** A doctor as listed in the marketplace, with clinic and working hours. */
export interface ListedDoctor extends Doctor {
  city: string;
  fee: number;
  experienceYears: number;
  languages: string[];
  about: string;
  clinic: Clinic;
  sessions: Session[];
  /** ISO weekdays (1 = Monday … 7 = Sunday) the clinic is closed. */
  closedWeekdays: number[];
  /** Demo rating, 1–5, and number of reviews. New doctors have none yet. */
  rating?: number;
  reviewCount?: number;
  /** Phone the doctor signs in with (mock only, never shown to patients). */
  phone?: string;
}

export const DEMO_DOCTOR_CODE = "demo0001";

/** Slot length in minutes, for every doctor in the demo. */
export const SLOT_MINUTES = 10;

export const CITIES = ["Srinagar", "Jammu", "Delhi", "Mumbai", "Bengaluru"];

export const SPECIALITIES = [
  "General physician",
  "Child specialist",
  "Dentist",
  "Skin specialist",
  "Eye specialist",
  "Heart specialist",
  "Bone specialist",
  "Gynaecologist",
  "ENT specialist",
];

const clinic = (name: string, address: string, extra: Partial<Clinic> = {}): Clinic => ({
  name,
  address,
  mapUrl: `https://maps.google.com/?q=${encodeURIComponent(address)}`,
  landmark: null,
  floor: null,
  parking: null,
  entryGate: null,
  ...extra,
});

const standard = [
  { from: "10:00", to: "13:30" },
  { from: "17:00", to: "19:00" },
];

export const seedDoctors: ListedDoctor[] = [
  {
    code: DEMO_DOCTOR_CODE,
    name: "Dr. Aisha Khan",
    speciality: "Child specialist",
    photoUrl: null,
    city: "Srinagar",
    fee: 400,
    experienceYears: 12,
    languages: ["English", "Hindi", "Urdu"],
    about: "Demo profile. Checks for newborns, vaccinations and common childhood illnesses.",
    clinic: clinic("City Clinic", "Lal Chowk, Srinagar", {
      landmark: "Next to the pharmacy",
      floor: "Second floor",
      parking: "Behind the building",
      entryGate: "Use the side gate after 5 pm",
    }),
    sessions: standard,
    closedWeekdays: [7],
  },
  {
    code: "demo0002",
    name: "Dr. Test Sharma",
    speciality: "General physician",
    photoUrl: null,
    city: "Srinagar",
    fee: 300,
    experienceYears: 8,
    languages: ["English", "Hindi"],
    about: "Demo profile. Fever, infections, blood pressure and routine check-ups.",
    clinic: clinic("Sample Health Centre", "Rajbagh, Srinagar"),
    sessions: [{ from: "09:00", to: "13:00" }],
    closedWeekdays: [7],
  },
  {
    code: "demo0003",
    name: "Dr. Demo Mehta",
    speciality: "Dentist",
    photoUrl: null,
    city: "Jammu",
    fee: 500,
    experienceYears: 15,
    languages: ["English", "Hindi"],
    about: "Demo profile. Fillings, root canal treatment and cleaning.",
    clinic: clinic("Example Dental Care", "Gandhi Nagar, Jammu"),
    sessions: standard,
    closedWeekdays: [4, 7],
  },
  {
    code: "demo0004",
    name: "Dr. Sample Reddy",
    speciality: "Skin specialist",
    photoUrl: null,
    city: "Bengaluru",
    fee: 700,
    experienceYears: 10,
    languages: ["English", "Kannada", "Telugu"],
    about: "Demo profile. Acne, allergies, hair fall and skin infections.",
    clinic: clinic("Placeholder Skin Clinic", "Indiranagar, Bengaluru"),
    sessions: [{ from: "11:00", to: "14:00" }, { from: "17:30", to: "20:00" }],
    closedWeekdays: [1],
  },
  {
    code: "demo0005",
    name: "Dr. Example Iyer",
    speciality: "Eye specialist",
    photoUrl: null,
    city: "Mumbai",
    fee: 600,
    experienceYears: 20,
    languages: ["English", "Hindi", "Marathi"],
    about: "Demo profile. Eye tests, glasses, cataract check-ups.",
    clinic: clinic("Mock Eye Hospital", "Andheri West, Mumbai"),
    sessions: standard,
    closedWeekdays: [7],
  },
  {
    code: "demo0006",
    name: "Dr. Trial Kapoor",
    speciality: "Heart specialist",
    photoUrl: null,
    city: "Delhi",
    fee: 1000,
    experienceYears: 18,
    languages: ["English", "Hindi", "Punjabi"],
    about: "Demo profile. Chest pain, ECG review and blood pressure.",
    clinic: clinic("Dummy Heart Centre", "Lajpat Nagar, Delhi"),
    sessions: [{ from: "10:00", to: "14:00" }],
    closedWeekdays: [6, 7],
  },
  {
    code: "demo0007",
    name: "Dr. Mock Bhat",
    speciality: "Bone specialist",
    photoUrl: null,
    city: "Srinagar",
    fee: 500,
    experienceYears: 9,
    languages: ["English", "Urdu", "Kashmiri"],
    about: "Demo profile. Joint pain, fractures and back pain.",
    clinic: clinic("Test Ortho Clinic", "Karan Nagar, Srinagar"),
    sessions: standard,
    closedWeekdays: [5],
  },
  {
    code: "demo0008",
    name: "Dr. Placeholder Nair",
    speciality: "Gynaecologist",
    photoUrl: null,
    city: "Bengaluru",
    fee: 800,
    experienceYears: 14,
    languages: ["English", "Malayalam", "Kannada"],
    about: "Demo profile. Pregnancy care and women's health.",
    clinic: clinic("Sample Women's Clinic", "Jayanagar, Bengaluru"),
    sessions: standard,
    closedWeekdays: [7],
  },
];

/** More obviously fake doctors, generated, so the list has enough to page through. */
const FAKE_FIRST = ["Test", "Demo", "Sample", "Mock", "Trial", "Example", "Dummy", "Placeholder"];
const FAKE_LAST = ["Rao", "Singh", "Das", "Joshi", "Malik", "Gupta", "Shah", "Menon"];
for (let i = 0; i < 28; i++) {
  const city = CITIES[i % CITIES.length];
  const speciality = SPECIALITIES[(i * 5) % SPECIALITIES.length];
  seedDoctors.push({
    code: `demo${String(i + 9).padStart(4, "0")}`,
    name: `Dr. ${FAKE_FIRST[i % 8]} ${FAKE_LAST[(i * 3) % 8]}`,
    speciality,
    photoUrl: null,
    city,
    fee: 200 + ((i * 7) % 9) * 100,
    experienceYears: 3 + ((i * 11) % 25),
    languages: ["English", "Hindi"],
    about: `Demo profile. ${speciality}.`,
    clinic: clinic(`Sample Clinic ${i + 1}`, `Main Road, ${city}`),
    sessions: standard,
    closedWeekdays: [7],
  });
}

/** Dummy ratings for the demo doctors (made up, like everything in this file). */
seedDoctors.forEach((d, i) => {
  d.rating = Math.round((3.8 + ((i * 7) % 12) / 10) * 10) / 10;
  d.reviewCount = 12 + ((i * 53) % 400);
});

export const demoEmergencyContacts: EmergencyContact[] = [{ label: "Call ambulance", phone: "108" }];

/** A fixed booking so the status page can be opened without booking first. */
export const DEMO_BOOKING_TOKEN = "demoBookingToken0000000000000001";
