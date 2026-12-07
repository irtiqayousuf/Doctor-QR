import { DoctorProfile } from "@/components/market/DoctorProfile";

/** Reads the URL on each visit (results come from the browser anyway). */
export const instant = false;

export default async function DoctorProfilePage({
  params,
  searchParams,
}: {
  params: Promise<{ code: string }>;
  searchParams: Promise<{ welcome?: string }>;
}) {
  const { code } = await params;
  const { welcome } = await searchParams;
  return <DoctorProfile code={code} welcome={welcome === "1"} />;
}
