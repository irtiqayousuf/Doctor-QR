import { StatusScreen } from "@/components/patient/StatusScreen";

/** Reads the URL on each visit (data comes from the browser). */
export const instant = false;

/** P-3. The private booking link from WhatsApp always opens here (DESIGN 6.1). */
export default async function BookingStatusPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ new?: string }>;
}) {
  const { token } = await params;
  const { new: isNew } = await searchParams;
  return <StatusScreen token={token} justBooked={isNew === "1"} />;
}
