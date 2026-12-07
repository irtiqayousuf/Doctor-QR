import { BookingScreen } from "@/components/patient/BookingScreen";

/** Reads the URL on each visit (data comes from the browser). */
export const instant = false;

/** P-1. The doctor's permanent public URL, encoded in the QR (FR-BOOK-01). */
export default async function BookingPage({
  params,
  searchParams,
}: {
  params: Promise<{ code: string }>;
  searchParams: Promise<{ date?: string }>;
}) {
  const { code } = await params;
  const { date } = await searchParams;
  return <BookingScreen code={code} initialDate={date} />;
}
