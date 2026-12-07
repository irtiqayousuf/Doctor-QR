import { redirect } from "next/navigation";
import { ConfirmScreen } from "@/components/patient/ConfirmScreen";

/** Reads the URL on each visit (data comes from the browser). */
export const instant = false;

/** P-2. Needs a chosen date and time; otherwise back to P-1. */
export default async function ConfirmPage({
  params,
  searchParams,
}: {
  params: Promise<{ code: string }>;
  searchParams: Promise<{ date?: string; time?: string }>;
}) {
  const { code } = await params;
  const { date, time } = await searchParams;
  if (!date || !time || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) redirect(`/d/${code}`);
  return <ConfirmScreen code={code} date={date} time={time} />;
}
