"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { QRCodeCanvas } from "qrcode.react";
import { Briefcase, CalendarX, ChevronRight, Clock, Download, IndianRupee, MapPin, MessageCircle, MessageSquareText, Share2, UserX } from "lucide-react";
import { Banner, Button, Skeleton, StatusBlock, buttonClasses } from "@/components/ui";
import { SESSION_KEY, getListedDoctor, logoutDoctor } from "@/lib/api/doctors";
import { useOrigin, useStored } from "@/lib/useBrowser";
import type { ListedDoctor } from "@/lib/api/mock-data";
import { formatTime } from "@/lib/time";
import { MarketShell } from "./MarketShell";
import { OpenStatusBadge } from "./OpenStatus";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const initials = (name: string) =>
  name.replace(/^Dr\.?\s*/i, "").split(/\s+/).map((p) => p[0]).slice(0, 2).join("").toUpperCase();

function Fact({ icon, label, children }: { icon: React.ReactNode; label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-4 border-b border-rule py-4 last:border-b-0">
      <span aria-hidden className="grid size-12 shrink-0 place-items-center rounded-ticket bg-ink-blue/10 text-ink-blue">
        {icon}
      </span>
      <div className="min-w-0">
        <dt className="text-body-small text-ink-muted">{label}</dt>
        <dd className="text-body">{children}</dd>
      </div>
    </div>
  );
}

function ShareAction({ icon, label, onClick, disabled }: { icon: React.ReactNode; label: string; onClick: () => void; disabled: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="flex min-h-14 flex-col items-center justify-center gap-0.5 text-caption font-semibold text-ink-muted transition-colors not-first:border-s not-first:border-rule hover:bg-paper-shade hover:text-ink-blue disabled:opacity-50"
    >
      {icon}
      {label}
    </button>
  );
}

export function DoctorProfile({ code, welcome }: { code: string; welcome: boolean }) {
  const router = useRouter();
  const [doc, setDoc] = useState<ListedDoctor | null>(null);
  const [missing, setMissing] = useState(false);
  const isMine = useStored(SESSION_KEY) === code;
  const origin = useOrigin();
  const bookingUrl = origin ? `${origin}/d/${code}` : "";
  const qrBox = useRef<HTMLDivElement>(null);

  useEffect(() => {
    getListedDoctor(code).then(setDoc).catch(() => setMissing(true));
  }, [code]);

  const [copied, setCopied] = useState(false);
  const shareText = doc ? `Book a turn with ${doc.name} (${doc.speciality}, ${doc.clinic.name})` : "";

  async function share() {
    if (!doc) return;
    if (navigator.share) {
      try { await navigator.share({ title: doc.name, text: shareText, url: bookingUrl }); } catch { /* cancelled */ }
      return;
    }
    await navigator.clipboard?.writeText(bookingUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function sendWhatsApp() {
    window.open(`https://wa.me/?text=${encodeURIComponent(`${shareText}: ${bookingUrl}`)}`, "_blank", "noopener");
  }

  /** Saves a ready-to-share image: name, specialty, clinic and the QR. */
  function saveCard() {
    const qr = qrBox.current?.querySelector("canvas");
    if (!qr || !doc) return;
    const W = 600, H = 820;
    const c = document.createElement("canvas");
    c.width = W; c.height = H;
    const g = c.getContext("2d");
    if (!g) return;
    const font = getComputedStyle(document.documentElement).fontFamily;
    const grad = g.createLinearGradient(0, 0, W, 0);
    grad.addColorStop(0, "#00206c"); grad.addColorStop(1, "#2f5fd1");
    g.fillStyle = "#ffffff"; g.fillRect(0, 0, W, H);
    g.fillStyle = grad; g.fillRect(0, 0, W, 170);
    g.fillStyle = "#ffffff"; g.textAlign = "center";
    g.font = `700 36px ${font}`; g.fillText(doc.name, W / 2, 80);
    g.font = `400 22px ${font}`; g.fillText(`${doc.speciality} · ${doc.clinic.name}`, W / 2, 122);
    g.drawImage(qr, (W - 400) / 2, 220, 400, 400);
    g.fillStyle = "#0f1b3d"; g.font = `700 26px ${font}`; g.fillText("Scan to book your turn", W / 2, 690);
    g.fillStyle = "#5a6478"; g.font = `400 20px ${font}`; g.fillText(doc.clinic.address, W / 2, 728);
    g.font = `400 18px ${font}`; g.fillText(bookingUrl.replace(/^https?:\/\//, ""), W / 2, 780);
    const a = document.createElement("a");
    a.href = c.toDataURL("image/png");
    a.download = `${doc.name.replace(/\W+/g, "-")}-booking-qr.png`;
    a.click();
  }

  if (missing) {
    return (
      <MarketShell>
        <div className="mx-auto max-w-patient px-4 py-12">
          <StatusBlock
            icon={<UserX className="size-10 text-ink-muted" />}
            heading="Doctor not found"
            text="This profile does not exist or is no longer listed."
            action={<Link href="/doctors" className={buttonClasses("primary")}>Find another doctor</Link>}
          />
        </div>
      </MarketShell>
    );
  }

  const closed = doc?.closedWeekdays.map((d) => WEEKDAYS[d - 1]).join(", ");

  return (
    <MarketShell>
      <div className="mx-auto grid w-full max-w-5xl gap-6 px-4 pt-6 pb-12 md:grid-cols-[1fr_380px]">
        {welcome && isMine && (
          <div className="md:col-span-2">
            <Banner tone="success">
              Your profile is live. Patients can find you in search, or scan your QR code to book.
            </Banner>
          </div>
        )}

        {/* Left: details */}
        <section className="min-w-0">
          {/* Header: big avatar, name, specialty, location */}
          {doc ? (
            <div className="flex items-center gap-5">
              <div className="relative shrink-0">
                {doc.photoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={doc.photoUrl} alt="" className="size-24 rounded-full object-cover sm:size-28" />
                ) : (
                  <span aria-hidden className="grid size-24 place-items-center rounded-full bg-ink-blue/10 text-display text-ink-blue sm:size-28">
                    {initials(doc.name)}
                  </span>
                )}
                <span aria-hidden className="absolute end-1.5 bottom-1.5 size-4 rounded-full bg-green ring-4 ring-canvas" />
              </div>
              <div className="min-w-0">
                <h1 className="text-display leading-tight">{doc.name}</h1>
                <p className="pt-0.5 text-title-small font-normal text-ink-muted">{doc.speciality}</p>
                <p className="flex items-start gap-1.5 pt-1.5 text-body-small text-ink">
                  <MapPin aria-hidden className="mt-0.5 size-4 shrink-0 text-ink-muted" />
                  {doc.clinic.name}, {doc.clinic.address}
                </p>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-5">
              <Skeleton className="size-24 rounded-full sm:size-28" />
              <div className="flex flex-1 flex-col gap-2">
                <Skeleton className="h-8 w-2/3" />
                <Skeleton className="h-5 w-1/3" />
                <Skeleton className="h-4 w-1/2" />
              </div>
            </div>
          )}

          {doc && (
            <>
              <div className="pt-6">
                <OpenStatusBadge doc={doc} className="px-4 py-2 text-body-small" />
              </div>
              {doc.about && <p className="max-w-xl pt-5 text-body text-ink-muted">{doc.about}</p>}

              <div className="mt-6 max-w-sm">
        {/* The booking QR card: the main thing on this page */}
        <div className="overflow-hidden rounded-sheet border border-rule bg-paper">
          {/* Who */}
          <div className="flex items-center gap-3 bg-primary-gradient px-4 py-4 text-white">
            {doc?.photoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={doc.photoUrl} alt="" className="size-12 shrink-0 rounded-full object-cover ring-2 ring-white/40" />
            ) : (
              <span aria-hidden className="grid size-12 shrink-0 place-items-center rounded-full bg-white/15 text-body font-bold ring-2 ring-white/30">
                {doc ? initials(doc.name) : ""}
              </span>
            )}
            <div className="min-w-0">
              <p className="truncate text-body font-semibold">{doc?.name ?? " "}</p>
              <p className="truncate text-caption text-white/75">
                {doc ? `${doc.speciality} · ${doc.clinic.name}` : " "}
              </p>
            </div>
          </div>
  
          {/* QR */}
          <div className="flex flex-col items-center px-4 pt-5 pb-4 text-center">
            <div ref={qrBox} className="rounded-ticket border border-rule bg-white p-3">
              {bookingUrl ? (
                <QRCodeCanvas value={bookingUrl} size={196} marginSize={0} fgColor="#0f1b3d" title={`Booking QR for ${doc?.name ?? "doctor"}`} />
              ) : (
                <Skeleton className="size-[196px]" />
              )}
            </div>
            <p className="pt-3 text-body-small font-semibold">
              {isMine ? "Print this and put it up at your clinic" : "Scan to book your turn"}
            </p>
            <p className="text-caption text-ink-muted">
              {doc ? doc.clinic.address : ""}
            </p>
          </div>
  
          {/* Share actions */}
          <div className="grid grid-cols-3 border-t border-rule">
            <ShareAction icon={<Share2 aria-hidden className="size-5" />} label={copied ? "Copied" : "Share"} onClick={share} disabled={!doc || !bookingUrl} />
            <ShareAction icon={<MessageCircle aria-hidden className="size-5" />} label="Send" onClick={sendWhatsApp} disabled={!doc || !bookingUrl} />
            <ShareAction icon={<Download aria-hidden className="size-5" />} label="Save" onClick={saveCard} disabled={!doc || !bookingUrl} />
          </div>
  
          <div className="border-t border-rule p-4">
            <Link href={`/d/${code}`} className={buttonClasses("secondary")}>Book a slot</Link>
          </div>
        </div>
              </div>
            </>
          )}
        </section>

        {/* Right: facts */}
        <aside className="flex flex-col gap-4 md:sticky md:top-4 md:self-start">
          {/* Facts: tinted icon tiles, hairlines between */}
          {doc && (
           <dl className="rounded-sheet border border-rule bg-paper px-5 py-2">
             <Fact icon={<IndianRupee className="size-5" />} label="Consultation fee">
               <span className="nums">₹{doc.fee}</span>, paid at the clinic
             </Fact>
             <Fact icon={<Briefcase className="size-5" />} label="Experience">
               {doc.experienceYears} years
             </Fact>
             <Fact icon={<Clock className="size-5" />} label="Timings">
               {doc.sessions.map((s) => `${formatTime(s.from)} – ${formatTime(s.to)}`).join(", ")}
             </Fact>
             {closed && (
               <Fact icon={<CalendarX className="size-5" />} label="Closed on">
                 {closed}
               </Fact>
             )}
             <Fact icon={<MapPin className="size-5" />} label="Clinic">
               {doc.clinic.name}, {doc.clinic.address}
               {doc.clinic.mapUrl && (
                 <a href={doc.clinic.mapUrl} target="_blank" rel="noreferrer" className="ms-2 inline-flex items-center font-semibold text-ink-blue underline underline-offset-4">
                   Map <ChevronRight aria-hidden className="size-4" />
                 </a>
               )}
             </Fact>
             <Fact icon={<MessageSquareText className="size-5" />} label="Speaks">
               {doc.languages.join(", ")}
             </Fact>
           </dl>
          )}

          {isMine && (
            <Button
              variant="quiet"
              onClick={() => {
                logoutDoctor();
                router.push("/");
              }}
            >
              Log out
            </Button>
          )}
        </aside>
      </div>
    </MarketShell>
  );
}
