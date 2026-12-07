import { RescheduleScreen } from "@/components/patient/RescheduleScreen";

/** Reads the URL on each visit (data comes from the browser). */
export const instant = false;

/** P-4 */
export default async function ReschedulePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return <RescheduleScreen token={token} />;
}
