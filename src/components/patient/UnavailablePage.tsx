import Link from "next/link";
import { AlertCircle, SearchX, UserX } from "lucide-react";
import { StatusBlock } from "@/components/ui";
import { PatientShell } from "./PatientShell";

/** DESIGN 14 / P-7. Never shows doctor or booking details. */
export type UnavailableCase = "not_found" | "doctor_unavailable" | "booking_not_found" | "error";

const content: Record<UnavailableCase, { icon: React.ReactNode; heading: string; text: string }> = {
  not_found: {
    icon: <SearchX />,
    heading: "This page was not found",
    text: "The link may be old or typed wrongly. To book, scan the doctor's QR code again.",
  },
  doctor_unavailable: {
    icon: <UserX />,
    heading: "This doctor is not taking online bookings",
    text: "Please contact the clinic directly.",
  },
  booking_not_found: {
    icon: <SearchX />,
    heading: "We could not find this booking",
    text: "Check the link in your WhatsApp message, or book again by scanning the doctor's QR.",
  },
  error: {
    icon: <AlertCircle />,
    heading: "Something went wrong",
    text: "Your booking is not affected. Try again in a moment.",
  },
};

export function UnavailablePage({ kind, onRetry }: { kind: UnavailableCase; onRetry?: () => void }) {
  const c = content[kind];
  return (
    <PatientShell title="Doctor QR">
      <StatusBlock
        icon={c.icon}
        heading={c.heading}
        text={c.text}
        action={
          kind === "error" && onRetry ? (
            <button onClick={onRetry} className="min-h-12 w-full rounded-control border-2 border-ink-blue font-semibold text-ink-blue">
              Try again
            </button>
          ) : undefined
        }
      />
      {kind === "not_found" && (
        <p className="mt-8 px-4 text-center text-body-small text-ink-muted">
          Demo: <Link className="text-ink-blue underline" href="/d/demo0001">open the demo doctor</Link>
        </p>
      )}
    </PatientShell>
  );
}
