"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, PhoneField } from "@/components/ui";
import { normalisePhone } from "@/lib/api/client";
import { loginDoctor } from "@/lib/api/doctors";
import { MarketShell } from "./MarketShell";

/** Doctor login. Mock: a registered number is enough; OTP comes with the backend. */
export function LoginScreen() {
  const router = useRouter();
  const [phone, setPhone] = useState("");
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const p = normalisePhone(phone);
    if (!p) return setError("Enter a 10-digit mobile number.");
    setBusy(true);
    setError(undefined);
    try {
      const doc = await loginDoctor(p);
      router.push(`/doctors/${doc.code}`);
    } catch {
      setError("No doctor is registered with this number.");
      setBusy(false);
    }
  }

  return (
    <MarketShell>
      <div className="mx-auto w-full max-w-patient px-4 pt-12 pb-12">
        <form noValidate onSubmit={submit} className="flex flex-col gap-4 rounded-ticket border border-rule bg-paper p-6">
          <div>
            <h1 className="text-title">Doctor login</h1>
            <p className="text-body text-ink-muted">Use the mobile number you registered with.</p>
          </div>
          <PhoneField label="Mobile number" value={phone} onChange={setPhone} error={error} />
          <Button type="submit" loading={busy}>Log in</Button>
          <p className="text-body-small text-ink-muted">
            Demo only: no OTP is sent yet. Patients don’t need an account to book.
          </p>
          <p className="border-t border-rule pt-4 text-center text-body-small">
            New here? <Link href="/register" className="text-ink-blue underline underline-offset-4">Register as a doctor</Link>
          </p>
        </form>
      </div>
    </MarketShell>
  );
}
