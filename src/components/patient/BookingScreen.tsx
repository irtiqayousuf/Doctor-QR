"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, DoctorHeader, SafetyNotice, Skeleton, StickyActionBar } from "@/components/ui";
import { getDoctor } from "@/lib/api/client";
import { ApiError, type DoctorProfileResponse } from "@/lib/api/types";
import { formatTime } from "@/lib/time";
import { PatientShell } from "./PatientShell";
import { SlotPicker } from "./SlotPicker";
import { UnavailablePage } from "./UnavailablePage";

/** P-1 Booking page (DESIGN 13.1). */
export function BookingScreen({ code, initialDate }: { code: string; initialDate?: string }) {
  const router = useRouter();
  const [data, setData] = useState<DoctorProfileResponse | null>(null);
  const [failure, setFailure] = useState<"doctor_unavailable" | "error" | null>(null);
  const [pick, setPick] = useState<{ date: string; time: string } | null>(null);

  useEffect(() => {
    getDoctor(code)
      .then(setData)
      .catch((e) => setFailure(e instanceof ApiError && e.code === "doctor_unavailable" ? "doctor_unavailable" : "error"));
  }, [code]);

  if (failure) return <UnavailablePage kind={failure} onRetry={() => location.reload()} />;

  return (
    <PatientShell
      title={data?.doctor.name ?? "Doctor QR"}
      actionBar={
        pick && (
          <StickyActionBar>
            <Button
              onClick={() => router.push(`/d/${code}/confirm?date=${pick.date}&time=${pick.time}`)}
            >
              Continue with {formatTime(pick.time)}
            </Button>
          </StickyActionBar>
        )
      }
    >
      {data ? (
        <>
          <div className="border-b border-rule bg-paper">
            <DoctorHeader
              name={data.doctor.name}
              speciality={data.doctor.speciality}
              clinic={data.clinic.name}
              area={data.clinic.address}
              photoUrl={data.doctor.photoUrl ?? undefined}
            />
          </div>
          <div className="py-4">
            <SafetyNotice
              text="For life-threatening emergencies, go to the nearest hospital or call an ambulance."
              numbers={data.emergencyContacts.map((c) => ({ label: c.label, tel: c.phone }))}
            />
          </div>
        </>
      ) : (
        <div className="flex flex-col gap-4 p-4" aria-label="Loading">
          <div className="flex items-center gap-4">
            <Skeleton className="size-16 rounded-full" />
            <div className="flex flex-1 flex-col gap-2">
              <Skeleton className="h-5 w-2/3" />
              <Skeleton className="h-4 w-1/2" />
            </div>
          </div>
          <Skeleton className="h-28" />
        </div>
      )}

      <h2 className="px-4 pt-2 pb-2 text-title-small">Choose a time</h2>
      <SlotPicker doctorCode={code} initialDate={initialDate} value={pick} onChange={setPick} />
      {/* Room so the sticky bar never covers the last row */}
      <div className="h-6" />
    </PatientShell>
  );
}
