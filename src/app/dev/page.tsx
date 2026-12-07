import Link from "next/link";
import { DEMO_BOOKING_TOKEN, DEMO_DOCTOR_CODE } from "@/lib/api/mock-data";

/** Dev index: links into the patient flow with dummy data. */
export default function Home() {
  const links = [
    { href: `/d/${DEMO_DOCTOR_CODE}`, label: "P-1 Booking page (start of the flow)", note: "What the QR code opens" },
    { href: `/b/${DEMO_BOOKING_TOKEN}`, label: "P-3 Booking status (demo booking)", note: "What the WhatsApp link opens" },
    { href: `/b/${DEMO_BOOKING_TOKEN}/reschedule`, label: "P-4 Reschedule", note: "From the status page" },
    { href: "/privacy", label: "P-6 Privacy notice", note: "Placeholder text" },
    { href: "/d/unknown1", label: "P-7 Doctor not available", note: "Unknown QR code" },
    { href: "/b/doesnotexist", label: "P-7 Booking not found", note: "Bad booking link" },
    { href: "/design", label: "Design system", note: "All components, light and dark" },
  ];
  return (
    <main className="mx-auto max-w-patient px-4 pt-12 pb-12">
      <h1 className="text-title">Doctor QR</h1>
      <p className="pt-1 pb-6 text-body text-ink-muted">Patient screens with dummy data.</p>
      <ul className="border-t border-rule bg-paper">
        {links.map((l) => (
          <li key={l.href} className="border-b border-rule">
            <Link href={l.href} className="flex min-h-14 flex-col justify-center px-4 py-3 active:bg-paper-shade">
              <span className="text-body font-semibold text-ink-blue">{l.label}</span>
              <span className="text-body-small text-ink-muted">{l.note}</span>
            </Link>
          </li>
        ))}
      </ul>
      <div className="pt-6 text-body-small text-ink-muted">
        <p className="font-semibold">Demo tips</p>
        <p>The day after tomorrow is fully booked and Sundays are closed.</p>
        <p>A phone number ending in 0000 shows the &quot;WhatsApp failed&quot; notice.</p>
        <p>Bookings are saved in this browser only.</p>
      </div>
    </main>
  );
}
