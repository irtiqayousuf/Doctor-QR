"use client";

import { useState } from "react";
import { MapPin, SearchX } from "lucide-react";
import {
  Banner, BottomSheet, Button, ConfirmDialog, DayTabs, DetailRow, DoctorHeader, LanguageButton, PhoneField,
  QueueRow, SafetyNotice, SegmentedChoice, SettingRow, Skeleton, SlotGrid, StatusBlock, StatusTag, Stepper,
  StickyActionBar, Switch, TextField, ThemeSwitch, Toast, TopBar, TurnTicket, WeekdaySelector, type Status,
} from "@/components/ui";

/** Living style guide for the DESIGN.md components. Sample data only. */
export default function DesignPage() {
  const [rtl, setRtl] = useState(false);
  const [day, setDay] = useState("d0");
  const [slot, setSlot] = useState<string | null>("10:30");
  const [phone, setPhone] = useState("98765");
  const [limit, setLimit] = useState(30);
  const [len, setLen] = useState<"10" | "15" | "20">("15");
  const [week, setWeek] = useState([true, true, true, true, true, true, false]);
  const [wa, setWa] = useState(true);
  const [sheet, setSheet] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [toast, setToast] = useState(false);

  const toggleDir = () => {
    const next = !rtl;
    setRtl(next);
    document.documentElement.dir = next ? "rtl" : "ltr";
  };

  return (
    <div className="pb-0">
      <TopBar title="Design system" action={<Button fullWidth={false} variant="quiet" onClick={toggleDir}>{rtl ? "Show LTR" : "Show RTL"}</Button>} />

      <main className="mx-auto flex max-w-patient flex-col gap-8 py-6">
        <div className="px-4">
          <ThemeSwitch />
        </div>

        <Section title="Colors">
          <div className="px-4 text-caption">
            <div className="bg-primary-gradient h-14 rounded-control" />
            Primary gradient: #00206C to #2F5FD1
          </div>
          <div className="grid grid-cols-3 gap-2 px-4">
            {["ink", "ink-blue", "ink-muted", "paper-shade", "rule", "field-border", "token-yellow", "red", "red-wash", "green", "green-wash", "amber", "amber-wash"].map((c) => (
              <div key={c} className="text-caption">
                <div className="h-10 rounded-control border border-rule" style={{ background: `var(--color-${c})` }} />
                {c}
              </div>
            ))}
          </div>
        </Section>

        <Section title="Type scale">
          <div className="flex flex-col gap-1 px-4">
            <p className="text-ticket-time nums">11:30</p>
            <p className="text-display">Display 32</p>
            <p className="text-title">Title 24</p>
            <p className="text-title-small">Title small 20</p>
            <p className="text-body">Body 17. आपकी बारी लगभग। آپ کی باری</p>
            <p className="text-body-small">Body small 15</p>
            <p className="text-caption">Caption 13</p>
          </div>
        </Section>

        <Section title="Turn ticket">
          <div className="flex flex-col gap-4 px-4">
            <TurnTicket state={{ kind: "live", from: "11:30", to: "11:50 am", updated: "1 minute ago", change: "Moved 15 minutes later" }} token={7} date="Tue 3 Dec" doctorName="Dr. A. Khan" />
            <TurnTicket state={{ kind: "reconnecting", from: "11:30", to: "11:50 am", lastUpdated: "11:02 am" }} token={7} date="Tue 3 Dec" doctorName="Dr. A. Khan" />
            <TurnTicket state={{ kind: "loading" }} token={7} date="Tue 3 Dec" doctorName="Dr. A. Khan" />
            <TurnTicket state={{ kind: "final", status: "Visit done" }} token={7} date="Tue 3 Dec" doctorName="Dr. A. Khan" />
          </div>
        </Section>

        <Section title="Doctor header and safety notice">
          <DoctorHeader name="Dr. Ayesha Khan" speciality="General physician" clinic="Khan Clinic" area="Bandra West" />
          <SafetyNotice
            text="This is not for emergencies. If someone has chest pain, trouble breathing or heavy bleeding, call now."
            numbers={[{ label: "Ambulance", tel: "108" }, { label: "Emergency", tel: "112" }]}
          />
        </Section>

        <Section title="Day tabs and slots">
          <DayTabs
            value={day}
            onChange={setDay}
            days={[
              { id: "d0", label: "Today", availability: "8 open" },
              { id: "d1", label: "Wed 4", availability: "12 open" },
              { id: "d2", label: "Thu 5", availability: "Full" },
              { id: "d3", label: "Fri 6", availability: "Closed" },
              { id: "d4", label: "Sat 7", availability: "3 open" },
            ]}
          />
          <div className="px-4 pt-4">
            <SlotGrid
              label="Pick a time"
              value={slot}
              onChange={setSlot}
              groups={[
                { label: "Morning", slots: ["10:00", "10:15", "10:30", "10:45", "11:15"] },
                { label: "Evening", slots: ["5:00", "5:15", "5:45"] },
              ]}
            />
          </div>
        </Section>

        <Section title="Buttons">
          <div className="flex flex-col gap-2 px-4">
            <Button>Confirm booking</Button>
            <Button loading>Confirm booking</Button>
            <Button variant="secondary">Change time</Button>
            <Button variant="quiet">Back</Button>
            <Button variant="danger" onClick={() => setConfirm(true)}>Close this day</Button>
            <Button variant="secondary" onClick={() => setSheet(true)}>Open quick adjust sheet</Button>
            <Button variant="secondary" onClick={() => setToast(true)}>Show toast</Button>
          </div>
        </Section>

        <Section title="Status tags">
          <div className="flex flex-wrap gap-2 px-4">
            {(["booked", "late", "done", "no_show", "cancelled", "emergency"] as Status[]).map((s) => <StatusTag key={s} status={s} />)}
          </div>
        </Section>

        <Section title="Queue rows">
          <div className="border-t border-rule">
            <QueueRow
              next token={4} name="Ravi Sharma" time="10:45 am" status="booked"
              actions={<><Button>Done</Button><Button variant="secondary">Late</Button><Button variant="secondary">No-show</Button></>}
            />
            <QueueRow emergency token={0} name="Emergency patient" time="Added 10:52 am" status="booked" />
            <QueueRow token={5} name="Fatima Begum" time="11:00 am" status="late" />
            <QueueRow token={3} name="Suresh Patil" time="10:30 am" status="done" />
            <QueueRow token={6} name="Anil Kumar" time="11:15 am" status="cancelled" />
          </div>
        </Section>

        <Section title="Rows">
          <div className="border-t border-rule">
            <SettingRow label="Weekly hours" value="Mon to Sat" />
            <SettingRow label="Daily limit" value="30" />
            <DetailRow icon={<MapPin className="size-5" />} label="Clinic">Khan Clinic, Hill Road, Bandra West</DetailRow>
          </div>
        </Section>

        <Section title="Form controls">
          <div className="flex flex-col gap-4 px-4">
            <TextField label="Patient name" placeholder="" helper="As you want the doctor to call you" />
            <TextField label="Patient name" error="Enter the patient's name" />
            <PhoneField label="WhatsApp number" value={phone} onChange={setPhone} helper="We send your turn time here" />
            <Stepper label="Daily limit" value={limit} onChange={setLimit} min={1} max={200} />
            <SegmentedChoice label="Slot length" value={len} onChange={setLen} options={[{ value: "10", label: "10 min" }, { value: "15", label: "15 min" }, { value: "20", label: "20 min" }]} />
            <WeekdaySelector label="Open on" days={["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]} value={week} onChange={setWeek} />
            <Switch label="WhatsApp reminders" checked={wa} onChange={setWa} />
          </div>
        </Section>

        <Section title="Banners">
          <div className="flex flex-col gap-2">
            <Banner tone="warning">Weak connection. Showing the last update from 11:02 am.</Banner>
            <Banner tone="error">We could not save your booking. Try again.</Banner>
            <Banner tone="success">Booking confirmed. We sent the details on WhatsApp.</Banner>
            <Banner>Bookings open 7 days ahead.</Banner>
          </div>
        </Section>

        <Section title="Skeleton and status page">
          <div className="flex flex-col gap-2 px-4">
            <Skeleton className="h-6 w-1/2" />
            <Skeleton className="h-12" />
          </div>
          <StatusBlock icon={<SearchX />} heading="This page does not exist" text="Check the link, or scan the doctor's QR code again." action={<Button variant="secondary">Go back</Button>} />
        </Section>

        <Section title="Top bar">
          <TopBar title="Dr. Ayesha Khan" action={<LanguageButton current="English" />} />
        </Section>
      </main>

      <StickyActionBar>
        <Button>Confirm booking</Button>
      </StickyActionBar>

      <BottomSheet open={sheet} onOpenChange={setSheet} title="Fewer patients today" primary={<Button onClick={() => setSheet(false)}>Save changes</Button>}>
        <Stepper label="Today's limit" value={limit} onChange={setLimit} min={1} />
        <p className="mt-2 text-body-small text-ink-muted">Existing bookings stay. Open slots above the limit close now.</p>
      </BottomSheet>

      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title="Close Tue 3 Dec?"
        consequence="This cancels 6 bookings. Each patient will get a WhatsApp message."
        confirmLabel="Close this day"
        keepLabel="Keep bookings"
        onConfirm={() => setConfirm(false)}
      />

      {toast && <Toast message="Marked done" action={{ label: "Undo", onClick: () => {} }} onClose={() => setToast(false)} />}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="px-4 text-title-small">{title}</h2>
      {children}
    </section>
  );
}
