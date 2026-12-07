# FEATURES.md: Doctor QR

| | |
|---|---|
| Product | Doctor QR (working name) |
| Document | Step-by-step development guide for every MVP feature |
| Depends on | PRD.md, DESIGN.md, ARCHITECTURE.md, BACKEND.md, API.md, AGENTS.md, PLAN.md, SETUP.md (all v0.1) |
| Version | 0.1 (draft) |
| Date | 2 December 2026 |

## 0. How to use this guide

- Each feature section tells a developer or coding agent **what to build, where the files go, which endpoints and components to use, and how to know it is done**.
- This guide adds no requirements. If it disagrees with PRD.md, DESIGN.md, ARCHITECTURE.md, API.md or BACKEND.md, those win, in that order.
- "ARCH" is ARCHITECTURE.md and "BE" is BACKEND.md. Requirement IDs (FR-BOOK-06) and screens (P-1, D-3) are from PRD.md. Task IDs (T-11) are from PLAN.md.
- DATABASE.md did not exist when this was written. Table definitions are in BE Section 3.
- Only MVP features are covered (PRD Section 15). Feature 19 is conditional on a pending decision.

---

## 1. Feature list

| ID | Feature | PRD reference | Screens | PLAN tasks | Priority | Effort |
|---|---|---|---|---|---|---|
| F-01 | Slot and capacity engine | FR-MODEL-01 to 04, FR-EMG-01 to 03, FR-DAY-01 to 04 | None | T-10, T-15, T-12 | High | L + S + M |
| F-02 | QR booking page | FR-BOOK-01 to 05, FR-EMG-08, 09 | P-1 | T-12, T-13 | High | M + L |
| F-03 | Quick booking | FR-BOOK-06 to 11, FR-TRUST-01, 05 | P-2 | T-11, T-14 | High | L + M |
| F-04 | Turn time and booking status | FR-TURN-01 to 07 | P-3 | T-20, T-21, T-22 | High | L + S + L |
| F-05 | Reschedule and cancel | FR-BOOK-12, 13 | P-4, P-5 | T-16, T-17 | High, Medium | M + M |
| F-06 | Unavailable and not-found pages | FR-PROF-05, PRD 14 | P-7 | T-18 | Medium | S |
| F-07 | Doctor sign-in | PRD 6, ARCH 10 | D-1 | T-40, T-41 | High | L + M |
| F-08 | Today's queue | FR-QUEUE-01 to 07 | D-3 | T-42, T-43, T-46 | High | M + M + L |
| F-09 | Emergency lane | FR-EMG-04 to 07 | D-3 | T-44, T-46 | High | S |
| F-10 | Quick adjust | FR-DAY-05, 06 | D-3 | T-45, T-46 | High | S |
| F-11 | Time off | FR-DAY-08, 09 | D-5 | T-47, T-48 | High, Medium | M + M |
| F-12 | Onboarding and profile | FR-PROF-01, 02, 05, 06 | D-2, D-6, D-8 | T-50, T-51, T-53, T-55 | High, Medium | M + M + L + M |
| F-13 | Schedule and limits | FR-DAY-01 to 04, 07, 10 | D-4 | T-52, T-54 | High | M + L |
| F-14 | Doctor's QR code | FR-PROF-03, 04 | D-7 | T-56 | High | M |
| F-15 | Admin approval | PRD D-6, NFR-14 | A-1 | T-57, T-58 | High, Medium | M + S |
| F-16 | WhatsApp messages and reminders | FR-MSG-01 to 05 | P-3, A-1 | T-60 to T-64, T-67 | High | 4 × M + 2 × S |
| F-17 | Languages | FR-MSG-06, 07 | All patient screens | T-08, T-66 | High | M + M |
| F-18 | Privacy, terms and consent | FR-TRUST-01 to 05 | P-6, P-8 | T-65 | Medium | S |
| F-19 | Walk-in entry (conditional) | PRD D-5 | D-3 | T-30 to T-32 | High if approved | M + S + M |

Effort: S is up to half a day, M about a day, L about two days (PLAN Section 0.1).

## 2. Feature dependencies

```mermaid
flowchart TD
    F01["F-01 Slot and<br/>capacity engine"] --> F02["F-02 Booking page"]
    F02 --> F03["F-03 Quick booking"]
    F01 --> F04["F-04 Turn time<br/>and status"]
    F03 --> F04
    F04 --> F05["F-05 Reschedule<br/>and cancel"]
    F07["F-07 Doctor sign-in"] --> F08["F-08 Today's queue"]
    F04 --> F08
    F08 --> F09["F-09 Emergency lane"]
    F08 --> F10["F-10 Quick adjust"]
    F08 --> F11["F-11 Time off"]
    F07 --> F12["F-12 Onboarding<br/>and profile"]
    F01 --> F13["F-13 Schedule<br/>and limits"]
    F07 --> F13
    F12 --> F14["F-14 QR code"]
    F12 --> F15["F-15 Admin approval"]
    F03 --> F16["F-16 WhatsApp<br/>messages"]
    F11 --> F16
    F17["F-17 Languages"] --> F02
    F18["F-18 Privacy, terms,<br/>consent"] --> F03
    F06["F-06 Unavailable pages"]
    F08 -.-> F19["F-19 Walk-in entry<br/>(if D-5 approved)"]
```

Build order follows PLAN.md phases: F-17 base and F-06 with the foundation, then F-01 to F-05, then F-07 to F-11, then F-12 to F-15, then F-16 and F-18.

## 3. Rules that apply to every feature

### 3.1 Build order inside a feature

1. **Domain rule** in `src/domain`, as pure functions, with unit tests in `tests/unit`.
2. **Query functions** in `src/db/queries`.
3. **Service** in `src/services`, with integration tests in `tests/integration`.
4. **Route** in `src/app/api`, using the route wrapper (BE Section 8.5).
5. **Check API.md** matches what the route returns. Fix the document in the same change if not.
6. **Components** in `src/components`, built only from DESIGN.md Section 5.
7. **Page** in `src/app`.
8. **States**: loading, empty and error, from PRD Section 14 and DESIGN.md Section 8.
9. **Text** in `messages/en.json`, `hi.json` and `ur.json`.
10. **End-to-end test** in `tests/e2e` when the feature completes a user journey.

### 3.2 Frontend rules

| Topic | Rule |
|---|---|
| Rendering | Pages render on the server and load their first data by calling services directly. Browser components are used only for interaction and polling (ARCH 4.1). |
| State | No global state library. State is local to a component. Server data is refetched, not cached (ARCH 4.2). |
| API calls | From browser components only, through one small fetch helper that reads the standard error shape (API 2.4) |
| Errors | Each error code maps to the behavior in API Section 14 |
| Styling | Design tokens only. Start and end, never left and right. |
| Shared hook | `src/components/hooks/use-polling.ts` handles interval, pause when hidden, and retry delays (ARCH 4.4) |

### 3.3 Backend rules

| Topic | Rule |
|---|---|
| Layers | Routes call one service. Services call domain and queries. No SQL outside `src/db/queries`. |
| Capacity changes | Always inside `withDayLock` (BE 8.1) |
| Identity | The doctor comes from the session, never from the request |
| Validation | A Zod schema in `src/lib/schemas.ts` for every input |
| Time | The current time is passed into domain functions. All conversions use `src/lib/clock.ts`. |

### 3.4 Database

All 13 tables are created by the five initial migrations in PLAN task T-04 (BE Section 5.4). **No MVP feature below needs a new migration.** Each feature lists the tables it reads and writes.

### 3.5 Agents and MCP

There are no AI agents in the product (ARCH Section 13). Every feature is built through the development pipeline in AGENTS.md Section 8: Planner, Backend Builder, Frontend Builder, Tester, Reviewer in a fresh session, and the owner merges.

| Step | MCP server used (AGENTS.md Section 4) |
|---|---|
| Checking a library call | Documentation lookup |
| Inspecting tables or seed data | Local database |
| Verifying a screen or journey | Browser automation, on the local app or a preview site |
| Reading the task and posting reports | Issue tracker |

Feature sections mention agents or MCP only where something beyond this applies.

### 3.6 Definition of done

A feature is done when its testing checklist passes, the review checklist in AGENTS.md Section 9.3 passes, and `pnpm lint`, `pnpm typecheck`, `pnpm test:unit` and `pnpm test:integration` are green.

---

## F-01. Slot and capacity engine

| | |
|---|---|
| **Objective** | Calculate, for any doctor and date, the slots, which are open, the capacity and the queue order. Everything else is built on this. |
| **Scope** | Pure rules and the day-state service. No screens. |
| **Out of scope** | Turn time estimates (F-04). Storing slots: they are never stored. |
| **Depends on** | Foundation (T-04, T-06) |

**Example flow**: Dr. Khan works 10:00 to 14:00 with 10-minute slots, lunch from 12:00 to 12:30, a limit of 30 and 3 emergency slots. The engine produces 21 slots, reserves 3 spread across the day, and reports 18 bookable.

### Backend

| File | Key functions and logic |
|---|---|
| `src/domain/config.ts` | Named constants (BE 8.2) |
| `src/domain/slots.ts` | `generateSlots`: walk each working period in slot-length steps, drop slots crossing the period end, drop slots overlapping personal time or closures, number the rest as tokens |
| `src/domain/emergency.ts` | `markReservedSlots`: positions `floor((i + 0.5) × S / n)`. `isReleased`: 60 minutes before start, same day. |
| `src/domain/capacity.ts` | `effectiveLimit`, `bookableCapacity`, `remainingCapacity`, `openSlots` with the four open-slot conditions (BE 8.3) |
| `src/domain/booking-rules.ts` | `isInBookingWindow`, `canChange`, `isUnderPhoneLimit` |
| `src/domain/queue.ts` | `orderQueue`, `nextPatient`, `canTransition` |
| `src/db/queries/schedule.ts`, `doctor-days.ts`, `bookings.ts` | Read functions, plus `withDayLock` |
| `src/services/day-state.ts` | `loadDayInputs`, `getDayState`, `getWindowSummary` |

**Tables**: reads `doctors`, `working_periods`, `daily_limits`, `personal_time_blocks`, `closures`, `doctor_days`, `bookings`.

**Endpoints**: none of its own. Used by every endpoint that shows slots, a queue or an estimate.

### Testing checklist

- [ ] Two working periods, a personal block, a partial closure, a whole-day closure
- [ ] A slot that would cross the end of a period is dropped
- [ ] Reserved placement for 0, 1, 3 and 5 slots, and more reserved than slots
- [ ] Release exactly at 60 minutes, and not on future days
- [ ] Limit below slots, above slots, zero, and lowered below existing bookings
- [ ] A booking made with an older slot length still blocks overlapping new slots
- [ ] Cancelled and emergency bookings do not count toward the limit
- [ ] Booking window edges in IST around midnight

---

## F-02. QR booking page

| | |
|---|---|
| **Objective** | A patient scans a QR and immediately sees who the doctor is, the safety notice and the times they can book |
| **Scope** | Public profile, day tabs, slot list, full and closed states |
| **Out of scope** | The booking form (F-03). Doctor search (PRD "Later"). |
| **Depends on** | F-01, F-17 base, base components (T-09) |
| **Design reference** | DESIGN 5.3, 5.4, 5.8, 5.11, 13.1, 11 (first screen rule) |

**Example flow**: Rahul scans the QR on the clinic door. The page opens in Hindi because his phone is in Hindi. Today is full, so the page says so and offers tomorrow. He taps tomorrow and sees times grouped under Morning and Afternoon.

### Backend

| Endpoint (API.md) | Service | Notes |
|---|---|---|
| `GET /doctors/{doctorCode}` (5.1) | `getPublicProfile` in `src/services/profile.ts` | Returns public fields only. Not approved: `doctor_unavailable`. |
| `GET /doctors/{doctorCode}/days` (5.2) | `getWindowSummary` | Status and open count per day |
| `GET /doctors/{doctorCode}/slots` (5.3) | `getDayState` | Open slots with `period` |

Routes: `src/app/api/v1/doctors/[doctorCode]/route.ts`, `days/route.ts`, `slots/route.ts`. Rate limit: 60 per minute per network address.

**Tables**: reads F-01's tables plus `clinics` and `emergency_contacts`.

### Frontend

| File | Purpose |
|---|---|
| `src/app/(patient)/d/[doctorCode]/page.tsx` | Server page. Loads profile, window summary and the first open day's slots through services. |
| `src/components/patient/doctor-header.tsx` | Photo or initials, name, speciality, clinic |
| `src/components/patient/safety-notice.tsx` | Notice and tap-to-call buttons. Never collapsed. |
| `src/components/patient/day-tabs.tsx` | Browser component. Tabs with "8 open", "Full", "Closed". |
| `src/components/patient/slot-grid.tsx` | Browser component. Three-column grid grouped by period. |
| `src/components/patient/slot-picker.tsx` | Holds selected date and time, fetches slots on tab change, shows the sticky "Continue with 10:40 am" |

**State**: selected date and selected time, local to `slot-picker`. **API calls**: `GET .../slots?date=` when the tab changes or the page regains focus. No polling. **Next step**: navigate to `/d/{doctorCode}/confirm?date=...&time=...`.

### Testing checklist

- [ ] Only bookable slots are shown. Past, booked, reserved and over-limit slots never appear.
- [ ] Fully booked today shows the message and the next open day
- [ ] Closed today, and no openings in the whole window, each show the right message
- [ ] Unknown or unapproved code shows the unavailable page
- [ ] Doctor header, safety notice and the first row of slots are visible without scrolling at 360 by 640
- [ ] Emergency numbers are tap-to-call
- [ ] Skeleton while loading. Retry on connection failure.
- [ ] No patient data of any kind in the three responses
- [ ] Page is inside the JavaScript budget

---

## F-03. Quick booking

| | |
|---|---|
| **Objective** | Confirm a booking with only a name and phone number, safely, even on a poor connection |
| **Scope** | Confirm screen, create-booking endpoint, consent record, message row |
| **Out of scope** | Sending the message (F-16). OTP (PRD D-2). |
| **Depends on** | F-02, F-18 (consent line) |
| **Design reference** | DESIGN 7 (forms), 13.1 (P-2), 5.2 |

**Example flow**: Rahul taps 10:40, taps Continue, types his name and number, and taps "Confirm booking". His signal drops. He taps again, and the same booking is returned instead of a duplicate.

### Backend

`POST /doctors/{doctorCode}/bookings` (API 5.4), route `src/app/api/v1/doctors/[doctorCode]/bookings/route.ts`, service `createBooking` in `src/services/booking.ts`.

Key logic (BE 10.1):

1. Rate limit by network address and by phone. Validate.
2. If a booking with this `requestKey` exists, return it with `200`.
3. Inside `withDayLock`: load day state, check window, slot open, capacity and phone limit.
4. Insert the booking with token number, booking token and slot length.
5. Insert `consent_records`, a `created` row in `queue_events`, and a `confirmation` row in `messages`.
6. Respond `201`. The message is sent after the response (F-16).
7. Map a unique-index error on the slot to `slot_taken`.

**Tables**: writes `doctor_days`, `bookings`, `consent_records`, `queue_events`, `messages`.

**Supporting files**: `src/lib/ids.ts` (booking token), `src/lib/schemas.ts` (name, phone, request key), `src/lib/rate-limit.ts`.

### Frontend

| File | Purpose |
|---|---|
| `src/app/(patient)/d/[doctorCode]/confirm/page.tsx` | Server page. Reads `date` and `time` from the URL. Shows compact doctor header and the chosen time with a "Change" link. |
| `src/components/patient/booking-form.tsx` | Browser component. Name and phone fields, consent line, "Confirm booking". |

**State**: field values, field errors, submitting flag, and a `requestKey` created once when the form mounts. **API call**: `POST .../bookings` with the selected language from the cookie. **On success**: go to `/b/{token}?new=1`.

| Error code | Behavior |
|---|---|
| `invalid_input` | Message under each field, focus on the first |
| `slot_taken` | Message, return to the slot list refreshed, new `requestKey` |
| `day_full` | Return to the booking page, which offers the next open day |
| `phone_limit_reached` | Message, form stays |
| `rate_limited` | Wait message |
| Network failure | Retry with the same `requestKey` |

### Testing checklist

- [ ] 20 parallel requests for one slot: exactly one booking
- [ ] One place left under the limit, 20 parallel requests for different slots: exactly one booking
- [ ] Same `requestKey` twice returns one booking
- [ ] Third active booking for one phone on one day is refused
- [ ] Phone accepted as 10 digits, with `+91`, with `91`, with a leading `0`. Stored in one format.
- [ ] Consent not accepted is refused. A consent record is stored with the notice version.
- [ ] Unknown body fields are refused
- [ ] A `confirmation` row exists in `messages` after booking
- [ ] Numeric keypad opens for the phone field. Autofill works.
- [ ] Three taps from slot to confirmed, beyond typing

---

## F-04. Turn time and booking status

| | |
|---|---|
| **Objective** | Show the patient an honest, live estimate of when their turn will come |
| **Scope** | Estimate rule, status endpoint, status page with the turn ticket, directions and clinic details |
| **Out of scope** | Leave-now alerts, live position, delay messages (all PRD "Next") |
| **Depends on** | F-01, F-03 |
| **Design reference** | DESIGN 5.1 (turn ticket), 9.2 (the one automatic motion), 13.1 (P-3), 12 (live announcement) |

**Example flow**: Rahul's ticket says "10:30 to 10:50 am". The doctor starts late and an emergency arrives. Within 30 seconds the ticket changes to "11:00 to 11:20 am" with the line "Moved 30 minutes later". After his visit the ticket turns grey and reads "Visit done".

### Backend

| File | Key logic |
|---|---|
| `src/domain/estimate.ts` | `estimateDay` (BE 8.3): future day or not started gives the slot time. Otherwise a cursor starts at now. Emergencies take the cursor. Booked patients take the later of slot start and cursor. Skip late patients. Jump past personal blocks. Range is ±10 minutes rounded to 5, never starting before now. |
| `src/services/booking.ts` | `getBookingStatus`: look up by token, return final state or the estimate from day state, plus `confirmationMessage` |

`GET /bookings/{bookingToken}` (API 6.2), route `src/app/api/v1/bookings/[bookingToken]/route.ts`. Rate limit: 12 per minute per token.

**Tables**: reads `bookings`, `messages`, `doctors`, `clinics`, and F-01's tables.

### Frontend

| File | Purpose |
|---|---|
| `src/app/(patient)/b/[bookingToken]/page.tsx` | Server page with the first status. Sets a strict referrer policy and no-index. |
| `src/components/patient/turn-ticket.tsx` | The ticket with five states: live, changed, reconnecting, loading, final |
| `src/components/patient/booking-status.tsx` | Browser component. Polls, compares estimates, announces changes. |
| `src/components/patient/clinic-details.tsx` | Detail rows for landmark, floor, parking, gate |
| `src/components/hooks/use-polling.ts` | Shared polling hook |

**State**: the latest `Booking`, the previous `estimate.from` (to compute "Moved 15 minutes later"), and connection status. **API call**: `GET /bookings/{token}` every 20 seconds while visible. Stop on a final status. Retry after 5, 10, 20 and 40 seconds on failure.

**Other behavior**: "Booking confirmed" shows only with `?new=1`. "Get directions" opens `clinic.mapUrl`. When `confirmationMessage` is `failed`, show "Save this page" with a copy-link button.

### Testing checklist

- [ ] Estimate cases: on time, doctor 30 minutes late, emergency added, late patient skipped, pushed past a personal block, catch-up through an empty reserved slot, future day
- [ ] Range never starts before the current time
- [ ] A queue change reaches the page within 30 seconds without a refresh
- [ ] Polling pauses when the tab is hidden and refreshes at once when shown
- [ ] Polling stops on done, no-show and cancelled
- [ ] Reconnecting state appears when polls fail, and clears itself
- [ ] The change is announced once to screen readers
- [ ] In Urdu the time range still reads left to right
- [ ] The response has no phone number
- [ ] Reduced-motion setting replaces the cross-fade with an instant change

---

## F-05. Reschedule and cancel

| | |
|---|---|
| **Objective** | Let a patient move or give up a booking in one tap, so the slot goes back to the doctor |
| **Scope** | Reschedule and cancel until the slot starts |
| **Out of scope** | Waitlist (PRD "Next") |
| **Depends on** | F-04 |
| **Design reference** | DESIGN 5.10 (confirm dialog), 13.1 (P-4, P-5) |

**Example flow**: Rahul cannot make 10:40. He opens the link, taps Reschedule, picks 12:30 and taps "Move to 12:30 pm". His link stays the same and 10:40 is open for someone else.

### Backend

| Endpoint | Service | Key logic |
|---|---|---|
| `POST /bookings/{token}/reschedule` (API 6.3) | `rescheduleBooking` | `canChange`, lock old and new day **in date order**, treat the booking's own slot as free on the same day, update the same row, `rescheduled` event with old values, new `reschedule` message |
| `POST /bookings/{token}/cancel` (API 6.4) | `cancelBooking` | `canChange`, set `cancelled_by_patient`, add event. No message. Repeat calls return `200`. |

Routes under `src/app/api/v1/bookings/[bookingToken]/`. **Tables**: writes `doctor_days`, `bookings`, `queue_events`, `messages`.

### Frontend

| File | Purpose |
|---|---|
| `src/app/(patient)/b/[bookingToken]/reschedule/page.tsx` | Current booking as a one-line summary, then `day-tabs` and `slot-grid` reused from F-02 |
| `src/components/patient/cancel-dialog.tsx` | Confirm dialog over P-3 with "Cancel booking" and "Keep booking" |

**State**: selected new slot. Buttons are hidden when `canChange` is false. **Errors**: `past_cutoff` hides both actions and explains. `slot_taken` refreshes the list.

### Testing checklist

- [ ] Reschedule within a day and across days
- [ ] Reschedule into a full day is refused
- [ ] The old slot is bookable immediately after either action
- [ ] The booking token is unchanged after rescheduling
- [ ] Both actions are refused once the slot has started
- [ ] Two opposite reschedules at once do not deadlock
- [ ] A cancelled booking's pending reminder is not sent
- [ ] After cancel, the ticket shows the final state and "Book again"

---

## F-06. Unavailable and not-found pages

| | |
|---|---|
| **Objective** | When something cannot be shown, say why and what to do, in the patient's language |
| **Scope** | The five cases in DESIGN Section 14 |
| **Depends on** | Base components |
| **Design reference** | DESIGN 14, 5.11 (status page block) |

**Example flow**: a patient scans an old QR for a suspended doctor and sees "This doctor is not taking online bookings. Please contact the clinic directly."

### Frontend

| File | Purpose |
|---|---|
| `src/app/not-found.tsx` | Unknown address |
| `src/app/error.tsx` | Unexpected failure, with "Try again" |
| `src/components/ui/status-page.tsx` | Icon, heading, one sentence, optional button |
| `src/app/(patient)/d/[doctorCode]/not-found.tsx`, `b/[bookingToken]/not-found.tsx` | Doctor unavailable, booking not found |

**Backend**: none. Pages react to `doctor_unavailable` and `booking_not_found`.

### Testing checklist

- [ ] Each of the five cases shows its own heading and text
- [ ] The language switch works on every one
- [ ] No doctor name or booking detail appears
- [ ] No error codes or technical text
- [ ] A signed-in doctor on an unknown address gets "Go to Today"

---

## F-07. Doctor sign-in

| | |
|---|---|
| **Objective** | Doctors and the admin sign in with a phone number and a one-time code, with nothing to remember |
| **Scope** | Sign-in, session, route protection, account creation at first sign-in, code delivery hook |
| **Out of scope** | Receptionist login (PRD "Next"). Real WhatsApp delivery of codes (F-16, T-64). |
| **Depends on** | Foundation |
| **Design reference** | DESIGN 13.2 (D-1), 6.2 (navigation) |

**Example flow**: Dr. Khan enters her number, receives a code, types it, and lands on onboarding the first time and on Today's queue after that.

### Backend

| File | Key logic |
|---|---|
| `src/auth/session.ts` | `getSession`, `requireDoctor`, `requireAdmin`. Used by every protected route and service. |
| `src/auth/ensure-user.ts` | At first sign-in: insert `app_users` (role `doctor`), a `doctors` row in `draft` with a new `doctor_code`, and seven default `daily_limits` |
| `src/middleware.ts` | Redirects `/doctor/*` and `/admin/*` to sign-in without a session |
| `src/app/api/hooks/auth-sms/route.ts` | Verifies the hook secret, calls `sendSignInCode`. Never stores or logs the code. (API 9.3) |
| `src/lib/api.ts` | Origin check on state-changing doctor and admin requests (API 3.4) |

**Tables**: writes `app_users`, `doctors`, `daily_limits`. **External**: Supabase Auth. If codes cannot be delivered over WhatsApp (ARCH V-1), switch to email codes.

### Frontend

| File | Purpose |
|---|---|
| `src/app/doctor/sign-in/page.tsx` | Phone step, then code step. One field and one button each. |
| `src/app/doctor/layout.tsx` | Doctor shell: bottom navigation on phones, rail from 960 wide. "Not live yet" banner when not approved. |
| `src/components/doctor/bottom-nav.tsx` | Today, Schedule, Time off, My QR, Profile |

**State**: step, phone, code, error. Calls the auth SDK, not this project's API. After sign-in: `onboardingStep` below 6 goes to `/doctor/setup`, otherwise `/doctor/today`.

### Testing checklist

- [ ] Wrong code, expired code and too many attempts each show a clear message
- [ ] `/doctor/today` without a session redirects to sign-in
- [ ] A doctor calling an admin endpoint gets `403`
- [ ] First sign-in creates the account rows exactly once, even with two fast requests
- [ ] The code never appears in logs or the database
- [ ] A request from another origin is refused
- [ ] Sign-out ends the session

---

## F-08. Today's queue

| | |
|---|---|
| **Objective** | Show the doctor who is next and let them record each visit in one tap |
| **Scope** | Queue for today and upcoming days, done, late, no-show, undo |
| **Out of scope** | Grace timers, check-in by scan, reports |
| **Depends on** | F-04, F-07 |
| **Design reference** | DESIGN 5.5 to 5.7, 9.3, 13.2 (D-3), 11 (one-hand queue) |

**Example flow**: Dr. Khan sees Rahul in the Next row and taps Done. A toast says "Marked done" with Undo. Sana moves up to Next. Imran is not there, so she taps Late and he moves to the Late section. He arrives later and she taps Done.

### Backend

| Endpoint | Service in `src/services/queue.ts` | Key logic |
|---|---|---|
| `GET /doctor/queue?date=` (API 7.7) | `getQueue` | Day state shaped into summary, emergencies, next, waiting, late, seen, cancelled |
| `POST /doctor/bookings/{id}/mark` (7.8) | `markVisit` | Load by ID **and** doctor ID. `canTransition`. Update status, add event. Return the queue. |
| `POST /doctor/bookings/{id}/undo` (7.9) | `undoMark` | Latest event **for that booking** must be a doctor's mark within 30 seconds. Restore and add an `undone` event. |

**Tables**: reads F-01's tables. Writes `bookings`, `queue_events`.

### Frontend

| File | Purpose |
|---|---|
| `src/app/doctor/today/page.tsx` | Server page with the first queue |
| `src/components/doctor/queue-view.tsx` | Browser component. Holds the queue, polls every 10 seconds, runs actions. |
| `src/components/doctor/queue-summary.tsx` | "18 of 30 booked" and the quick-adjust button |
| `src/components/doctor/next-row.tsx` | Highlighted row with Done, Late, No-show |
| `src/components/doctor/queue-row.tsx` | Token badge, name, time, status tag |
| `src/components/doctor/queue-section.tsx` | Emergency, Waiting, Late, Seen (collapsed) |

**State**: the `Queue` object, the action in progress, the last action for undo. Every action response replaces the whole queue. Section order is fixed. For other dates the list shows without action buttons.

### Testing checklist

- [ ] Order: emergencies, next, waiting by slot time, late, seen
- [ ] Each allowed status change works. Disallowed ones return `invalid_transition`.
- [ ] Undo restores the previous status, and only for that booking
- [ ] Undo after the window is refused
- [ ] Doctor A cannot read, mark or undo Doctor B's booking and gets `booking_not_found`
- [ ] Every change writes a `queue_events` row with a time
- [ ] A new booking appears without a refresh
- [ ] A failed action returns the row to its previous state with a retry
- [ ] Connection lost shows the banner and blocks actions
- [ ] Empty day points to My QR. All visits done shows the day summary.
- [ ] Next row and its buttons are within thumb reach on a large phone

---

## F-09. Emergency lane

| | |
|---|---|
| **Objective** | Handle emergencies without breaking the booked queue or the daily limit |
| **Scope** | Add emergency in two taps, separate list at the top. Reserved slots are built in F-01, the safety notice in F-02. |
| **Out of scope** | Urgent request button, delay messages, daily emergency limit (PRD "Next") |
| **Depends on** | F-08 |
| **Design reference** | DESIGN 5.5 (emergency row), 9.3, 13.2 |

**Example flow**: a child arrives with a high fever. The receptionist taps Add in the Emergency section and then "Add emergency". The child appears at the top. Waiting patients' tickets move later on their next update.

### Backend

`POST /doctor/emergencies` (API 7.10), service `addEmergency`. Insert a `bookings` row with source `emergency`, today's date, no slot and no token, plus a `created` event. No day lock is needed, because emergencies do not use capacity. Marking accepts `done` only.

**Tables**: writes `bookings`, `queue_events`.

### Frontend

`src/components/doctor/add-emergency-sheet.tsx`: bottom sheet with an optional name field and the primary button reachable at once. The Emergency section is always shown, with "No emergency patients" when empty, so Add is always in the same place.

### Testing checklist

- [ ] Added with no name and with a name
- [ ] Appears above all booked patients
- [ ] `bookedCount` and capacity do not change
- [ ] Waiting patients' estimates shift by one slot length
- [ ] An empty reserved slot later absorbs the delay
- [ ] Two taps from the queue to added

---

## F-10. Quick adjust

| | |
|---|---|
| **Objective** | "Take fewer patients today" in one tap |
| **Scope** | Set or clear a limit for one date |
| **Depends on** | F-08 |
| **Design reference** | DESIGN 5.9 (stepper), 9.3 |

**Example flow**: Dr. Khan is tired. She taps "Take fewer today", lowers 30 to 20 and taps "Take 20 patients today". 18 are already booked, so only 2 more can book.

### Backend

`PUT /doctor/days/{date}/limit` (API 7.11), service `setDayLimit` in `src/services/schedule.ts`. Inside `withDayLock`, set `doctor_days.limit_override`. `null` clears it. A value below the current count is accepted.

### Frontend

`src/components/doctor/quick-adjust-sheet.tsx`: stepper showing the limit and the number already booked. The button label states the number.

### Testing checklist

- [ ] Lowering closes open slots on the booking page at once
- [ ] A limit below current bookings keeps them and stops new ones
- [ ] `null` returns to the weekday limit
- [ ] The weekday limit for other dates is unchanged
- [ ] A booking racing with the change cannot exceed the new limit

---

## F-11. Time off

| | |
|---|---|
| **Objective** | Close a day or some hours quickly, and tell affected patients |
| **Scope** | List, preview, create, delete closures |
| **Depends on** | F-08. Messages are sent by F-16. |
| **Design reference** | DESIGN 5.10 (confirm dialog), 13.2 (D-5) |

**Example flow**: Dr. Khan must leave at noon on Friday. She closes 12:00 to 14:00. The dialog says "This cancels 6 bookings. Each patient will get a WhatsApp message." She confirms.

### Backend

| Endpoint | Service | Key logic |
|---|---|---|
| `GET /doctor/closures` (7.12) | list | Upcoming only |
| `POST /doctor/closures/preview` (7.13) | `previewClosure` | Count active bookings inside the closure |
| `POST /doctor/closures` (7.14) | `createClosure` | `withDayLock`, recount, compare with `confirmedCount`, insert closure, cancel bookings, add events, add a `cancelled_by_doctor` message for each |
| `DELETE /doctor/closures/{id}` (7.15) | `deleteClosure` | Does not restore bookings |

**Tables**: writes `doctor_days`, `closures`, `bookings`, `queue_events`, `messages`.

### Frontend

| File | Purpose |
|---|---|
| `src/app/doctor/time-off/page.tsx` | List of closures as rows, "Close a day or hours" button |
| `src/components/doctor/closure-form.tsx` | Date, "Whole day" or "Part of the day", time fields |
| `src/components/doctor/closure-confirm-dialog.tsx` | States the count. On `closure_count_changed`, shows again with the new count. |

### Testing checklist

- [ ] Whole day and part of a day
- [ ] Preview count matches what is cancelled
- [ ] A booking made between preview and confirm triggers `closure_count_changed`
- [ ] One message row per cancelled booking
- [ ] Closed time disappears from the booking page at once
- [ ] Deleting a closure reopens the time and restores nothing
- [ ] Cancelled patients see "Cancelled by the doctor" and "Book again"

---

## F-12. Onboarding and profile

| | |
|---|---|
| **Objective** | A doctor goes from first sign-in to "sent for approval" in under 5 minutes on a phone |
| **Scope** | Five onboarding steps, profile editing, photo upload, submit |
| **Out of scope** | Automated verification (PRD "Next"). More than one clinic. |
| **Depends on** | F-07, F-13 (steps 3 and 4 use the schedule endpoint) |
| **Design reference** | DESIGN 16.2, 13.2 (D-6), 7 |

**Example flow**: Dr. Dar signs in for the first time. He fills in About you, Your clinic, accepts the default hours, sets his limit to 25, reviews and taps "Send for approval". He sees "Sent for approval" and can already view his QR, marked "Not live yet".

### Backend

| Endpoint | Service in `src/services/profile.ts` | Key logic |
|---|---|---|
| `GET /doctor/profile` (7.1) | `getOwnProfile` | |
| `PATCH /doctor/profile` (7.2) | `updateProfile`, `saveOnboardingStep` | Partial update. Step moves forward by one only when that step's fields are present. Emergency contacts replace the list. |
| `POST /doctor/profile/photo` (7.3) | `uploadPhoto` | Check type by content, cap 5 MB, crop, resize to 400, strip metadata, store under a generated name |
| `POST /doctor/onboarding/submit` (7.4) | `submitForApproval` | Check required fields and at least one working day. Set `pending`. |

**Tables**: writes `doctors`, `clinics`, `emergency_contacts`. **External**: Supabase Storage through `src/integrations/storage.ts`.

### Frontend

| File | Purpose |
|---|---|
| `src/app/doctor/setup/page.tsx` | Loads the profile and opens the saved step |
| `src/components/doctor/onboarding/step-*.tsx` | About you, Your clinic, Your hours, Protect your day, Review |
| `src/components/doctor/onboarding/progress.tsx` | "Step 2 of 5" with the step name |
| `src/components/doctor/onboarding/sent.tsx` | The sent-for-approval screen |
| `src/app/doctor/profile/page.tsx` | Setting rows by group, approval banner, sign out |
| `src/components/doctor/photo-picker.tsx` | Preview and "Change photo" |

**State**: the current step's fields. Each "Continue" saves through `PATCH` (steps 1 and 2) or `PUT /doctor/schedule` (steps 3 and 4). Defaults are pre-filled. Step 4 shows the live capacity line.

### Testing checklist

- [ ] Each step saves, and leaving and returning resumes at the same step
- [ ] A step cannot be skipped
- [ ] Submit with a missing item names it in `fields`
- [ ] Defaults allow continuing without typing on steps 3 and 4
- [ ] Map link accepts Google Maps links only
- [ ] Photo: wrong type, too large, and a renamed non-image are refused. Location data is removed.
- [ ] `code` and `approvalStatus` cannot be changed through `PATCH`
- [ ] "Not live yet" banner shows until approval, then the one-time "Your page is live" message
- [ ] Completed on a 360-wide phone in under 5 minutes

---

## F-13. Schedule and limits

| | |
|---|---|
| **Objective** | Let the doctor define the working week, the daily cap and protected personal time, and see the effect at once |
| **Scope** | Working periods, slot length, daily limit per weekday, personal time, reserved emergency slots, capacity preview |
| **Out of scope** | Separate morning and evening limits, time check warning (PRD "Next") |
| **Depends on** | F-01, F-07 |
| **Design reference** | DESIGN 13.2 (D-4), 5.9, 7 |

**Example flow**: Dr. Khan adds a prayer break from 13:15 to 13:35 on Fridays. The summary for Friday changes from "21 slots" to "19 slots". Existing Friday bookings are untouched.

### Backend

| Endpoint | Service in `src/services/schedule.ts` | Key logic |
|---|---|---|
| `GET /doctor/schedule` (7.5) | `getSchedule` | Returns 7 days, each with `capacity` computed by F-01 |
| `PUT /doctor/schedule` (7.6) | `saveSchedule` | Validate. In one transaction replace `working_periods` and `personal_time_blocks`, upsert `daily_limits`, update slot length and reserved count on `doctors`. Never touch bookings. |

### Frontend

| File | Purpose |
|---|---|
| `src/app/doctor/schedule/page.tsx` | Week summary at the top, then setting rows in four groups |
| `src/components/doctor/schedule/hours-editor.tsx` | Weekday selector, up to two periods per day |
| `src/components/doctor/schedule/limit-editor.tsx` | Stepper per weekday |
| `src/components/doctor/schedule/personal-time-editor.tsx` | Label, times, weekdays |
| `src/components/doctor/schedule/capacity-line.tsx` | "This gives you 27 bookable slots on Monday" |

**State**: a working copy of the whole schedule. Explicit "Save changes". Leaving with unsaved changes prompts. The whole object is sent on every save.

### Testing checklist

- [ ] Overlapping periods, end before start, and a block with no weekday are refused with field paths
- [ ] Limit 0 closes the weekday on the booking page
- [ ] Capacity preview matches what the booking page offers
- [ ] Existing bookings are unchanged after a save
- [ ] After a slot-length change, old bookings still block the right time
- [ ] A working day with zero capacity warns but saves

---

## F-14. Doctor's QR code

| | |
|---|---|
| **Objective** | Give the doctor a QR that never changes and prints cleanly |
| **Scope** | View, download as SVG or PNG, printable sheet, copy link |
| **Out of scope** | Poster and card designs (PRD "Later") |
| **Depends on** | F-12 |
| **Design reference** | DESIGN 5.11 (QR panel), 13.2 (D-7) |

**Example flow**: Dr. Khan opens My QR, taps "Download for printing" and prints a sheet with her name, the QR and "Scan to book your turn" in three languages.

### Backend

`GET /doctor/qr` (API 7.16, 11.2), route `src/app/api/v1/doctor/qr/route.ts`, `getQrCode` in `src/services/profile.ts`, generator in `src/integrations/qr.ts`. The QR holds only `{APP_URL}/d/{doctorCode}`.

### Frontend

`src/app/doctor/qr/page.tsx` and `src/components/doctor/qr-panel.tsx`. The printable sheet is a print-styled layout using the SVG. "Copy booking link" is the secondary action. Not approved: the panel carries a "Not live yet" note.

### Testing checklist

- [ ] The QR scans to the booking page with two different scanner apps
- [ ] The QR is identical after profile edits
- [ ] SVG and PNG download with the right file name
- [ ] The printed sheet scans from paper at A6 size
- [ ] The three-language line is correct

---

## F-15. Admin approval

| | |
|---|---|
| **Objective** | Stop fake doctor profiles by approving each one by hand |
| **Scope** | List by status, approve, suspend, view failed messages |
| **Out of scope** | Editing doctors, viewing patients |
| **Depends on** | F-12 |
| **Design reference** | DESIGN 13.2 (A-1). Existing components only. |

**Example flow**: the owner opens the admin page, sees Dr. Dar waiting, checks his registration number against the public register and taps Approve. His booking page goes live.

### Backend

| Endpoint | Service in `src/services/admin.ts` |
|---|---|
| `GET /admin/doctors` (8.1) | `listDoctors`, cursor pagination |
| `POST /admin/doctors/{id}/approve` (8.2) | `approveDoctor`, from `pending` or `suspended` |
| `POST /admin/doctors/{id}/suspend` (8.3) | `suspendDoctor`, from `approved`. Bookings are not cancelled (BE BD-4). |
| `GET /admin/messages` (8.4) | `listFailedMessages`, no personal data |

All require `requireAdmin`. The first admin is created as in BE Section 6.

### Frontend

`src/app/admin/doctors/page.tsx` with a status filter, rows and buttons. A second view lists failed messages.

### Testing checklist

- [ ] A doctor session gets `403` on every admin endpoint
- [ ] Approve makes the booking page live. Suspend makes it unavailable at once.
- [ ] Approving a `draft` is refused
- [ ] No response contains a patient name, phone number or message content
- [ ] Pagination returns each doctor exactly once

---

## F-16. WhatsApp messages and reminders

| | |
|---|---|
| **Objective** | Confirmations, reminders and cancellations reach patients on WhatsApp, and a failed message never breaks a booking |
| **Scope** | Four patient message types in three languages, sign-in codes, retries, delivery results, scheduled job, anonymization |
| **Out of scope** | SMS fallback, leave-now alerts, delay messages (PRD "Next") |
| **Depends on** | F-03, F-05, F-11. Owner tasks O-03 and O-08 for real sending. |
| **Design reference** | DESIGN 8.2 ("Message not sent") |

**Example flow**: Rahul books at 9:15 for 10:40. He gets a confirmation at once, in Hindi, with his link. At 9:40 he gets a reminder. Another patient's message fails five times, and appears on the admin's failed list while her booking stands.

### Backend

| File | Key logic |
|---|---|
| `src/integrations/whatsapp/provider.ts` | The `MessagingProvider` interface, one method per message type |
| `src/integrations/whatsapp/cloud-api.ts` | Real client |
| `src/integrations/whatsapp/fake.ts` | Used in tests and in `log` mode |
| `src/integrations/whatsapp/templates.ts` | Template name per type and language |
| `src/integrations/whatsapp/webhook.ts` | Signature check on the raw body, payload parsing |
| `src/services/messaging.ts` | `enqueueMessage` (inside the caller's transaction), `sendNow` (after commit), `processDueMessages` (claim with skip-locked, send, retry at 1, 5, 15, 60 minutes, fail after 5), `recordDeliveryResult`, `sendSignInCode` |
| `src/services/jobs.ts` | `runScheduledJobs`: create reminders for bookings 55 to 65 minutes away, send due messages, anonymize old bookings daily, clean rate limits |

| Endpoint | Purpose |
|---|---|
| `GET` and `POST /api/hooks/whatsapp` (API 9.1, 9.2) | Handshake and delivery results |
| `POST /api/jobs/run` (API 9.4) | Triggered every 5 minutes |

**Tables**: writes `messages`, `bookings` (anonymization), `rate_limits`.

**External integrations**: WhatsApp Cloud API (SETUP Section 11.4), Supabase Cron (SETUP 11.2). `MESSAGING_MODE` controls real sending: `log`, `allowlist`, `live`.

**Agents**: agents always run in `log` mode and never hold the WhatsApp access token (AGENTS 9.1).

### Frontend

- P-3: when `confirmationMessage` is `failed`, show the "Save this page" notice (in `booking-status.tsx`).
- A-1: failed messages list (F-15).

### Testing checklist

- [ ] A failed send does not fail or roll back the booking
- [ ] Retry timing, and stop after 5 attempts
- [ ] Two overlapping job runs never send one message twice
- [ ] Reminder is created once per booking time, and again after a reschedule
- [ ] No reminder for a booking made less than 60 minutes ahead
- [ ] No reminder for a cancelled booking
- [ ] Message language matches the booking's language
- [ ] Webhook with a bad signature is rejected before the body is read
- [ ] A repeated delivery event causes no error
- [ ] `allowlist` mode sends only to listed numbers
- [ ] Sign-in codes are never stored or logged
- [ ] Anonymization clears name and phone on bookings and their messages after 12 months
- [ ] On staging: a real confirmation, reminder and cancellation arrive on a test phone

---

## F-17. Languages

| | |
|---|---|
| **Objective** | Every patient screen works fully in English, Hindi and Urdu |
| **Scope** | Language detection, switch, message files, right-to-left layout, fonts per language |
| **Out of scope** | Kashmiri. Doctor screens in other languages (PRD A-14). |
| **Depends on** | Foundation |
| **Design reference** | DESIGN 3 (typography), 5.11 (language switch), 12.1 (right-to-left rules) |

**Example flow**: Sana's phone is set to Urdu. The booking page opens in Urdu, right to left. Times and her token number still read left to right. She switches to English from the top bar and the choice is remembered.

### Implementation

| File | Purpose |
|---|---|
| `src/i18n/` | Detect from the cookie, then the phone's language, then English. Set page language and direction. |
| `messages/en.json`, `hi.json`, `ur.json` | All visible text, keyed by screen |
| `src/components/ui/language-switch.tsx` | Button showing the current language in its own script, opening a sheet |
| Font loading | Only the selected language's fonts load. Text shows in the system font first. |

**Rules**: language is not in the URL (ARCH 4.3). Western digits in all languages (DESIGN DD-3). Layout uses start and end only. Text never truncates. English is the reference text. Hindi and Urdu written by agents is flagged for a native-speaker check (AGENTS AG-5).

**Backend**: bookings store `language`, which decides the message language (F-16). API error codes are translated by the page.

### Testing checklist

- [ ] First visit follows the phone's language, else English
- [ ] The choice survives a reload and applies to the status page
- [ ] Every key exists in all three files (automated check)
- [ ] In Urdu: layout mirrors, back arrow mirrors, times, phone numbers and tokens stay left to right
- [ ] No text is cut off at 360 wide in any language
- [ ] Screen readers announce in the right language
- [ ] Only one language's fonts are downloaded

---

## F-18. Privacy, terms and consent

| | |
|---|---|
| **Objective** | Tell patients plainly what is stored and why, and record that they were told |
| **Scope** | Consent line at booking, privacy notice, terms page, minimal data |
| **Out of scope** | Self-service data export and deletion (PRD "Later"). Writing the legal text: that is the lawyer's work (PRD D-9). |
| **Depends on** | Base components. The Terms page needs DESIGN decision DD-4. |
| **Design reference** | DESIGN 15 (long-text layout) |

**Example flow**: on the confirm screen Rahul reads one line saying his name and number are stored to manage his booking, with links to Privacy and Terms. He taps Privacy, reads the "In short" block, and goes back.

### Implementation

| File | Purpose |
|---|---|
| `content/privacy.en.md`, `.hi.md`, `.ur.md`, and the same for `terms` | The text. Placeholders are clearly marked until the lawyer's text arrives. |
| `src/app/(patient)/privacy/page.tsx`, `terms/page.tsx` | Long-text layout: title, last updated, "In short" block, numbered sections |
| `src/components/patient/consent-line.tsx` | Used in the booking form (F-03) |
| `src/components/patient/footer.tsx` | Privacy and Terms links on every patient page |

**Backend**: the notice version is a constant on the server. `createBooking` stores it in `consent_records` (F-03). No medical field exists anywhere (FR-TRUST-02).

**Agents**: agents never write or change legal text (AGENTS 9.1).

### Testing checklist

- [ ] Both pages open without sign-in, in all three languages
- [ ] A missing translation shows English with a one-line note
- [ ] The consent line and both links are on the confirm screen
- [ ] Each booking has a consent record with the current notice version
- [ ] No placeholder text remains at launch (PLAN T-83)

---

## F-19. Walk-in entry (conditional)

**Build only if PRD decision D-5 is approved and recorded in `docs/DECISIONS.md`.**

| | |
|---|---|
| **Objective** | Let staff add a patient who arrives without booking, so the queue and estimates stay correct |
| **Scope** | Add a walk-in to today's queue |
| **Depends on** | F-08, decision D-5, and a DESIGN.md update for the entry control |

**Example flow**: a patient walks in at 11:00. The receptionist taps "Add walk-in", types the name, and the patient gets the next open slot at 11:20 with token 9.

### Implementation

| Step | Detail |
|---|---|
| 1 | Update PRD Section 15, DESIGN 13.2, API.md and BE Section 9 first (T-31) |
| 2 | Backend (T-30): new endpoint `POST /doctor/walk-ins` with `name` and optional `phone`. Service `addWalkIn` in `src/services/queue.ts`: inside `withDayLock`, take the next open slot, insert with source `walk_in`, count toward the limit. |
| 3 | Frontend (T-32): a second button beside "Add emergency", reusing the sheet pattern |

**Database**: no migration. `bookings.source` already allows `walk_in`.

### Testing checklist

- [ ] Takes the next open slot and gets its token number
- [ ] Counts toward the daily limit
- [ ] Refused with a clear message when the day is full or no slots remain
- [ ] Cannot double-book against a simultaneous online booking

---

## 4. Journey coverage

Each PRD journey is complete when these features are done and its end-to-end test passes.

| Journey (PRD Section 7) | Features | End-to-end test |
|---|---|---|
| J1 Patient books a visit | F-01, F-02, F-03, F-17, F-18 | T-23 |
| J2 Patient follows the turn | F-04 | T-23 |
| J3 Patient reschedules or cancels | F-05 | T-23 |
| J4 Doctor sets up | F-07, F-12, F-13, F-14, F-15 | T-59 |
| J5 Doctor runs the day | F-08 | T-49 |
| J6 Doctor protects the day | F-10, F-11 | T-49 |
| J7 An emergency arrives | F-09 | T-49 |

## 5. File map by feature

A quick index of where each feature's code lives.

| Feature | Domain | Services | API routes (under `src/app/api`) | Pages (under `src/app`) | Components |
|---|---|---|---|---|---|
| F-01 | `slots`, `capacity`, `emergency`, `queue`, `booking-rules` | `day-state` | | | |
| F-02 | | `profile`, `day-state` | `v1/doctors/[doctorCode]`, `/days`, `/slots` | `(patient)/d/[doctorCode]` | `patient/doctor-header`, `safety-notice`, `day-tabs`, `slot-grid`, `slot-picker` |
| F-03 | | `booking` | `v1/doctors/[doctorCode]/bookings` | `(patient)/d/[doctorCode]/confirm` | `patient/booking-form`, `consent-line` |
| F-04 | `estimate` | `booking` | `v1/bookings/[bookingToken]` | `(patient)/b/[bookingToken]` | `patient/turn-ticket`, `booking-status`, `clinic-details`, `hooks/use-polling` |
| F-05 | | `booking` | `.../reschedule`, `.../cancel` | `(patient)/b/[bookingToken]/reschedule` | `patient/cancel-dialog` |
| F-06 | | | | `not-found`, `error` | `ui/status-page` |
| F-07 | | `auth/session`, `auth/ensure-user` | `hooks/auth-sms` | `doctor/sign-in`, `doctor/layout` | `doctor/bottom-nav` |
| F-08 | `queue` | `queue` | `v1/doctor/queue`, `bookings/[id]/mark`, `/undo` | `doctor/today` | `doctor/queue-view`, `queue-summary`, `next-row`, `queue-row`, `queue-section` |
| F-09 | | `queue` | `v1/doctor/emergencies` | | `doctor/add-emergency-sheet` |
| F-10 | `capacity` | `schedule` | `v1/doctor/days/[date]/limit` | | `doctor/quick-adjust-sheet` |
| F-11 | | `schedule` | `v1/doctor/closures`, `/preview`, `/[id]` | `doctor/time-off` | `doctor/closure-form`, `closure-confirm-dialog` |
| F-12 | | `profile` | `v1/doctor/profile`, `/photo`, `onboarding/submit` | `doctor/setup`, `doctor/profile` | `doctor/onboarding/*`, `photo-picker` |
| F-13 | | `schedule` | `v1/doctor/schedule` | `doctor/schedule` | `doctor/schedule/*` |
| F-14 | | `profile` | `v1/doctor/qr` | `doctor/qr` | `doctor/qr-panel` |
| F-15 | | `admin` | `v1/admin/doctors`, `/approve`, `/suspend`, `v1/admin/messages` | `admin/doctors` | |
| F-16 | | `messaging`, `jobs` | `hooks/whatsapp`, `jobs/run` | | |
| F-17 | | | | | `ui/language-switch`, `src/i18n`, `messages/` |
| F-18 | | | | `(patient)/privacy`, `(patient)/terms` | `patient/footer`, `content/` |

---

*End of FEATURES.md. When a feature's files, endpoints or steps change, update its section in the same change.*