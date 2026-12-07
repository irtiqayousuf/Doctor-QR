import { DoctorResults } from "@/components/market/DoctorResults";

/** Reads the URL on each visit (results come from the browser anyway). */
export const instant = false;

/** Search results: /doctors?q=&city= */
export default async function DoctorsPage({ searchParams }: { searchParams: Promise<{ q?: string; city?: string; maxFee?: string }> }) {
  const { q = "", city = "", maxFee = "" } = await searchParams;
  return <DoctorResults q={q} city={city} maxFee={Number(maxFee) || 0} />;
}
