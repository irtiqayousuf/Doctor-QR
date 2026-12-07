# PRD: Doctor QR

| | |
|---|---|
| Product | Doctor QR (working name) |
| Document | Product Requirements Document, source of truth for the coding agent |
| Version | 0.1 (draft for approval) |
| Date | 2 December 2026 |
| Status | Awaiting owner approval on Section 18 |

**How to read this document**

- **[ASSUMPTION]** marks something not stated in the original feature list that was filled in to make the product buildable. Each one is collected in Section 17.
- **[DECISION D-n]** marks a choice that needs the owner's approval. Each one is collected in Section 18 with a recommendation.
- Requirement IDs (for example `FR-BOOK-03`) are stable. Other documents and the coding agent must refer to them by ID.
- Anything not listed in MVP scope (Section 15) must not be built without approval.

---

## 1. Overview

Doctor QR is a mobile web booking system for independent doctors and small clinics. A patient scans the doctor's QR code, picks a time, enters a name and phone number, and receives an estimated turn time. The doctor controls how many patients are seen per day, blocks personal time, and keeps a separate lane for emergencies.

No app download is needed on either side.

## 2. Problem

**For patients**

- Booking means calling the clinic or turning up and waiting, often for hours.
- A token number says nothing about when the turn will actually come.
- Patients do not know when to leave home, so they arrive too early or miss their turn.

**For doctors**

- There is no cap on the day. Patients keep arriving and the day overruns.
- Lunch, prayer and family time get absorbed by the queue.
- Emergencies break the queue, and waiting patients are not told why.
- Phone bookings take staff time and produce no-shows.

## 3. Value proposition

> A booking system that protects the doctor's day and keeps the patient's wait honest.

| For | Promise |
|---|---|
| Patient | Book in three taps from a QR scan. See an estimated turn time that updates as the queue moves. |
| Doctor | Set a daily limit and personal time that patients cannot book into. Handle emergencies without breaking the queue. |

## 4. Target users

| User | Description | Key needs |
|---|---|---|
| Patient | Adult booking for self or a family member, on an Android phone, often on a slow or unstable connection. May not be comfortable in English. | Fast booking, honest wait time, directions, no app. |
| Doctor | Independent practitioner or doctor in a small clinic, seeing roughly 15 to 40 patients a day, managing bookings on a phone. | Control of the day, a simple queue, little setup. |
| Clinic staff | Receptionist or assistant who handles the queue at the desk. | Add emergency patients, mark visits. |
| Platform admin | The product owner. | Approve doctors before they go public. |

**[ASSUMPTION A-1]** The first market is India, with patient-facing content in English, Hindi and Urdu. All times are in IST.

## 5. Goals and non-goals

**Goals for MVP**

1. A patient can go from QR scan to confirmed booking in under one minute.
2. A doctor can cap the day and block personal time, and the cap is always respected.
3. Every patient sees an estimated turn time range that stays reasonably accurate through the day.
4. Emergencies can be added without corrupting the regular queue.

**Non-goals for MVP**

- Doctor discovery or a marketplace.
- Payments.
- Medical records, prescriptions or any clinical data.
- A native mobile app.

## 6. Roles and permissions

| Capability | Patient (no login) | Doctor | Admin |
|---|---|---|---|
| View a doctor's booking page | Yes | Yes | Yes |
| Create a booking | Yes | No | No |
| View, reschedule or cancel own booking (via private link) | Yes | No | No |
| View queue and all bookings for own clinic | No | Yes | No |
| Mark visits done, late or no-show | No | Yes | No |
| Add emergency patient | No | Yes | No |
| Edit schedule, limits, personal time, blocks | No | Yes | No |
| Edit profile and clinic details, download QR | No | Yes | No |
| Approve or suspend a doctor profile | No | No | Yes |

Notes:

- Patients have no account. Access to a booking is through a private, unguessable link issued at confirmation.
- A separate receptionist login is not in MVP. **[ASSUMPTION A-2]** Staff use the doctor's login on a clinic device during MVP.
- **[DECISION D-6]** Doctor profiles are approved manually by the admin before the QR page goes public.

## 7. Core user journeys

### J1. Patient books a visit

1. Patient scans the QR at the clinic, on a card or on a prescription pad.
2. The doctor's booking page opens in the phone browser.
3. Patient sees the doctor's profile, the safety notice and open slots for today and the coming days.
4. Patient taps a slot.
5. Patient enters name and phone number and confirms.
6. Patient sees the confirmation with an estimated turn time range, and receives a WhatsApp confirmation with the private booking link.

### J2. Patient follows the turn and reaches the clinic

1. Patient opens the booking link from WhatsApp.
2. The status page shows the current estimated turn time range, which updates without a manual refresh.
3. Patient taps Directions to open the clinic in Google Maps and reads the clinic details (landmark, floor, parking, gate).
4. Patient receives one reminder message before the visit.

### J3. Patient reschedules or cancels

1. Patient opens the booking link and taps Reschedule or Cancel.
2. For reschedule, patient picks a new slot. The old slot is released immediately.
3. For cancel, patient confirms. The slot returns to the open list.

### J4. Doctor sets up

1. Doctor signs in and completes the profile: name, photo, speciality, clinic address, map location, clinic details.
2. Doctor sets working days, hours, slot length, personal time blocks, the daily limit per weekday and the number of reserved emergency slots.
3. Admin approves the profile.
4. Doctor downloads and prints the QR.

### J5. Doctor runs the day

1. Doctor opens Today's queue and sees who is next.
2. After each visit, doctor marks it done. If the patient is not present, doctor marks late or no-show.
3. Estimates for waiting patients update automatically.

### J6. Doctor protects the day

1. Doctor taps "Take fewer patients today" and lowers today's limit. Open slots update at once.
2. Or doctor closes specific hours or a whole day. Affected patients are informed.

### J7. An emergency arrives

1. Doctor or staff taps Add emergency and saves.
2. The patient appears in the emergency list at the top of the queue.
3. Estimates for waiting patients shift accordingly.

## 8. User stories

**Patient**

- US-P1: As a patient, I want to book by scanning a QR so that I do not need to call or install an app.
- US-P2: As a patient, I want to see open slots for today and the next few days so that I can pick a time that suits me.
- US-P3: As a patient, I want to book with only my name and phone number so that it takes seconds.
- US-P4: As a patient, I want to see roughly when my turn will come so that I can plan when to leave.
- US-P5: As a patient, I want the estimate to change if the doctor is running late so that I am not waiting at the clinic without reason.
- US-P6: As a patient, I want directions and plain-language clinic details so that I can find the place.
- US-P7: As a patient, I want to reschedule or cancel in one tap so that my slot goes to someone else.
- US-P8: As a patient, I want the page in my own language.
- US-P9: As a patient, I want to be told clearly when the doctor is fully booked and when the next opening is.
- US-P10: As a patient with a life-threatening problem, I want to be told to go to a hospital rather than book a slot.

**Doctor**

- US-D1: As a doctor, I want a daily booking limit so that my day has an end.
- US-D2: As a doctor, I want different limits on different weekdays.
- US-D3: As a doctor, I want to block lunch, prayer and family time so that nobody can book into them.
- US-D4: As a doctor, I want to reduce today's intake in one tap when I am tired or busy.
- US-D5: As a doctor, I want reserved emergency slots that cannot be booked online.
- US-D6: As a doctor, I want to add an emergency patient quickly without disturbing the booked list.
- US-D7: As a doctor, I want to see who is next and mark each visit so that the queue stays correct.
- US-D8: As a doctor, I want to close a day or some hours quickly and have patients informed.
- US-D9: As a doctor, I want a printable QR for my cards, pads and clinic board.

## 9. Features and functional requirements

### 9.1 Booking model

**[DECISION D-1]** The original feature list mixes time slots, token numbers and a daily limit. This PRD uses one model:

- The doctor's schedule produces fixed time slots for each day.
- Each slot holds one patient.
- The queue order for the day is the slot order.
- The estimated turn time starts as the slot time and then moves with the live queue.

| ID | Requirement |
|---|---|
| FR-MODEL-01 | Slots for a day are generated from working hours and slot length, excluding personal time blocks and closed periods. |
| FR-MODEL-02 | Bookable capacity for a day is the lower of the daily limit and the number of slots that are not reserved for emergencies. |
| FR-MODEL-03 | A slot can never hold more than one active booking, even if two patients confirm at the same moment. |
| FR-MODEL-04 | **[ASSUMPTION A-3]** Each booking shows a token number equal to the slot's position in the day (first slot is 1). |

### 9.2 Patient booking

| ID | Requirement |
|---|---|
| FR-BOOK-01 | Each doctor has one permanent public URL, encoded in the QR. Opening it requires no login and no app. |
| FR-BOOK-02 | The booking page shows doctor photo, name, speciality, clinic address, the safety notice and a language switch. |
| FR-BOOK-03 | The page lists open slots for today and the following days. **[ASSUMPTION A-4]** The booking window is today plus the next 6 days. |
| FR-BOOK-04 | Slots that have started, are booked, are reserved or fall beyond the daily limit are not offered. |
| FR-BOOK-05 | When today's capacity is reached, the page shows "Fully booked today" and offers the next day with an open slot. |
| FR-BOOK-06 | The booking form collects name and phone number only. Phone number is validated as a 10-digit Indian mobile number. |
| FR-BOOK-07 | Scan to confirmed booking takes at most three taps beyond typing: pick slot, confirm details, done. |
| FR-BOOK-08 | A consent line with a link to the privacy notice is shown at the confirm step (see FR-TRUST-01). |
| FR-BOOK-09 | On confirmation the patient sees the status page and is sent a WhatsApp confirmation containing the private booking link. |
| FR-BOOK-10 | **[ASSUMPTION A-5]** A phone number can hold at most 2 active bookings per doctor per day. This reduces abuse while OTP is not in MVP. |
| FR-BOOK-11 | Repeated booking attempts from one device or network are rate limited. |
| FR-BOOK-12 | The patient can reschedule or cancel from the booking link until the slot's start time. A released slot returns to the open list immediately. |
| FR-BOOK-13 | Reschedule keeps the same booking link and sends an updated WhatsApp message. |

### 9.3 Turn time and getting there

| ID | Requirement |
|---|---|
| FR-TURN-01 | The status page shows the estimated turn time as a range, for example "11:30 to 11:50", together with the token number. |
| FR-TURN-02 | **[ASSUMPTION A-6]** The estimate is the later of: (a) the slot's start time, and (b) the current time plus the number of waiting patients ahead multiplied by the slot length. Personal time blocks are skipped over. |
| FR-TURN-03 | **[ASSUMPTION A-7]** The range is the estimate minus 10 minutes to plus 10 minutes, rounded to 5 minutes, and never starts before the current time. |
| FR-TURN-04 | The status page reflects queue changes within 30 seconds without a manual refresh, and shows when it was last updated. |
| FR-TURN-05 | A Directions button opens the clinic location in Google Maps. |
| FR-TURN-06 | Clinic details (landmark, floor, parking, entry gate) are shown in plain text as entered by the doctor. |
| FR-TURN-07 | After the visit is marked done, no-show or cancelled, the status page shows that final state and a "Book again" link. |

### 9.4 The doctor's day

| ID | Requirement |
|---|---|
| FR-DAY-01 | The doctor sets a daily booking limit for each weekday. Default is 30. A limit of 0 means closed. |
| FR-DAY-02 | The doctor sets working hours for each weekday. **[ASSUMPTION A-8]** Up to two working periods per day (for example morning and evening) are supported, sharing one daily limit. |
| FR-DAY-03 | The doctor sets one slot length for the practice. **[ASSUMPTION A-9]** Options are 5, 10, 15, 20 and 30 minutes, default 10. |
| FR-DAY-04 | The doctor creates personal time blocks (label, start, end, weekdays). No slot is generated inside a block. The end of working hours is a hard stop for booking. |
| FR-DAY-05 | Quick adjust: from Today's queue the doctor lowers or raises today's limit in one tap. Open slots update immediately. |
| FR-DAY-06 | Lowering a limit below the number of existing bookings keeps those bookings and stops new ones. |
| FR-DAY-07 | The schedule screen shows the resulting bookable capacity for each day so the doctor can see the effect of the settings. |
| FR-DAY-08 | Holiday and hours block: the doctor closes a full day or a time range on a specific date. Patients see it immediately. |
| FR-DAY-09 | If a block covers existing bookings, the doctor is shown the count and must confirm. On confirm, those bookings are cancelled and each patient gets a WhatsApp message with a rebooking link. |
| FR-DAY-10 | Schedule changes apply to future slots only and never move or delete existing bookings without the confirmation in FR-DAY-09. |

### 9.5 Emergency lane

| ID | Requirement |
|---|---|
| FR-EMG-01 | The doctor sets a number of reserved emergency slots per day (0 to 5, default 3). These cannot be booked online. |
| FR-EMG-02 | **[ASSUMPTION A-10]** Reserved slots are spread evenly across the working hours. |
| FR-EMG-03 | **[ASSUMPTION A-11]** An unused reserved slot opens for online booking 60 minutes before its start time, if the daily limit has not been reached. |
| FR-EMG-04 | Add emergency: from Today's queue, the doctor or staff adds an emergency patient in two taps. Name and phone are optional. |
| FR-EMG-05 | Emergency patients appear in a separate list above the regular queue and are seen next. |
| FR-EMG-06 | Emergency patients do not count toward the daily limit. |
| FR-EMG-07 | Adding an emergency shifts estimates for waiting patients through the normal estimate rule (FR-TURN-02). No separate delay message is sent in MVP. |
| FR-EMG-08 | The booking page always shows the safety notice: for life-threatening emergencies, go to the nearest hospital or call an ambulance. |
| FR-EMG-09 | The doctor can add local hospital and ambulance numbers, shown with the safety notice as tap-to-call links. |

### 9.6 Queue management

| ID | Requirement |
|---|---|
| FR-QUEUE-01 | Today's queue lists emergency patients first, then booked patients in slot order, with name, token, slot time and status. |
| FR-QUEUE-02 | The next patient is clearly highlighted. |
| FR-QUEUE-03 | The doctor marks each visit as Done, Late or No-show. Each action takes one tap and can be undone for a short period. |
| FR-QUEUE-04 | A patient marked Late stays in the queue, flagged, and is skipped for now. The doctor can later mark them Done or No-show. |
| FR-QUEUE-05 | The doctor can view bookings for upcoming days. |
| FR-QUEUE-06 | The queue shows new bookings and cancellations without a manual refresh. |
| FR-QUEUE-07 | Every status change is recorded with its time. |

Booking statuses: `Booked`, `Late`, `Done`, `No-show`, `Cancelled by patient`, `Cancelled by doctor`.

### 9.7 Doctor profile and QR

| ID | Requirement |
|---|---|
| FR-PROF-01 | Profile fields: name, photo, speciality, registration number, clinic name, address, map location, clinic details text, emergency contact numbers. |
| FR-PROF-02 | The map location is set by pasting a Google Maps link or picking a point. |
| FR-PROF-03 | The doctor can view and download a print-quality QR code with the doctor's name beneath it. |
| FR-PROF-04 | The QR never changes for a doctor, so printed material stays valid. |
| FR-PROF-05 | A profile is not public until approved by the admin. An unapproved or suspended profile shows an "unavailable" page. |
| FR-PROF-06 | **[ASSUMPTION A-12]** One doctor has one clinic and one QR in MVP. |

### 9.8 Communication

| ID | Requirement |
|---|---|
| FR-MSG-01 | WhatsApp messages in MVP: booking confirmation, reschedule confirmation, visit reminder, cancellation by doctor. |
| FR-MSG-02 | **[ASSUMPTION A-13]** One reminder is sent 60 minutes before the slot time. It is skipped if the booking was made less than 60 minutes ahead. |
| FR-MSG-03 | Every message includes the doctor's name, the date, the estimated time and the private booking link. |
| FR-MSG-04 | Messages are sent in the language the patient used when booking. |
| FR-MSG-05 | If a message fails to send, the booking still stands. The failure is recorded and the on-screen confirmation tells the patient to save the link. |
| FR-MSG-06 | Patient-facing pages are available in English, Hindi and Urdu. Urdu is laid out right to left. The language choice is remembered on the device. |
| FR-MSG-07 | **[ASSUMPTION A-14]** The doctor dashboard is in English only in MVP. |

### 9.9 Trust, privacy and safety

| ID | Requirement |
|---|---|
| FR-TRUST-01 | A short consent line at booking states what is stored (name, phone number, booking details) and why, with a link to the full privacy notice. |
| FR-TRUST-02 | No medical details, symptoms or reasons for visit are collected. |
| FR-TRUST-03 | Booking links are unguessable and reveal only that one booking. |
| FR-TRUST-04 | A doctor can see only the bookings of their own clinic. |
| FR-TRUST-05 | The consent given at booking is recorded with its time and the notice version. |

### 9.10 Business

| ID | Requirement |
|---|---|
| FR-BIZ-01 | **[DECISION D-7]** All doctors are on a free plan in MVP. |
| FR-BIZ-02 | Every QR scan lands on the doctor's page, so returning patients can rebook without calling. No extra build is needed for this. |

## 10. Non-functional requirements

| ID | Area | Requirement |
|---|---|---|
| NFR-01 | Performance | The booking page is usable within 3 seconds on a 3G connection on a low-cost Android phone. |
| NFR-02 | Performance | Slot list and booking confirmation respond within 1 second on a normal 4G connection. |
| NFR-03 | Weak networks | A dropped connection never causes a duplicate booking. The user can retry safely. |
| NFR-04 | Compatibility | Works in Chrome on Android, Safari on iOS, and in-app browsers opened from WhatsApp and camera QR scanners. |
| NFR-05 | Mobile first | All patient and doctor screens are designed for a phone. Doctor screens also work on a desktop browser. |
| NFR-06 | Availability | 99.5% uptime target, with maintenance outside clinic hours. |
| NFR-07 | Correctness | No double booking of a slot under any timing conditions. The daily limit is never exceeded by online bookings. |
| NFR-08 | Security | All traffic is encrypted. Doctor sessions expire. Public endpoints are rate limited. |
| NFR-09 | Privacy | Only the data in Section 12 is collected. Designed to comply with India's Digital Personal Data Protection Act. **[DECISION D-9]** |
| NFR-10 | Accessibility | Large tap targets, readable text sizes, strong contrast, and no information conveyed by color alone. |
| NFR-11 | Localization | All patient-facing text is translatable without code changes. Right-to-left layout is supported. |
| NFR-12 | Scale | **[ASSUMPTION A-15]** MVP supports up to 50 doctors with up to 60 bookings per doctor per day. |
| NFR-13 | Reliability | Daily backups. Booking data can be restored to within the last 24 hours. |
| NFR-14 | Observability | Errors, failed messages and failed bookings are logged and visible to the admin. |
| NFR-15 | Time | All dates and times are stored consistently and displayed in IST, in 12-hour format. |

## 11. Pages and screens

### Patient (public, no login)

| ID | Screen | Purpose |
|---|---|---|
| P-1 | Booking page (QR landing) | Doctor profile, safety notice, day selector, open slots, language switch. |
| P-2 | Confirm details | Name, phone number, consent line, confirm button. |
| P-3 | Booking status | Estimated turn range, token, date, Directions, clinic details, Reschedule, Cancel. Updates live. |
| P-4 | Reschedule | Slot list for choosing a new time. |
| P-5 | Cancel confirmation | Confirm and result. |
| P-6 | Privacy notice | What is stored and why. |
| P-7 | Unavailable page | Invalid QR, unapproved or suspended doctor, expired booking link. |

### Doctor (login required)

| ID | Screen | Purpose |
|---|---|---|
| D-1 | Sign in | Doctor authentication. |
| D-2 | First-time setup | Guided profile and schedule setup. |
| D-3 | Today's queue (home) | Emergency list, regular queue, mark actions, quick adjust, add emergency, switch to upcoming days. |
| D-4 | Schedule and limits | Working hours, slot length, daily limits per weekday, personal time blocks, reserved emergency slots, capacity preview. |
| D-5 | Holidays and blocks | Close a day or hours on a date, list of upcoming blocks. |
| D-6 | Profile and clinic | Profile fields, clinic details, emergency numbers. |
| D-7 | My QR | View and download the QR. |
| D-8 | Account | Sign out, approval status. |

### Admin

| ID | Screen | Purpose |
|---|---|---|
| A-1 | Doctors list | View, approve and suspend doctor profiles. View failed messages. |

## 12. Data requirements

This section describes what must be stored. The detailed schema belongs in `database.md`.

| Entity | Key information | Notes |
|---|---|---|
| Doctor | Name, photo, speciality, registration number, login identity, approval status, public URL identifier | One per account. |
| Clinic | Name, address, map location, clinic details text, emergency numbers | One per doctor in MVP. |
| Weekly schedule | For each weekday: working periods, daily limit | |
| Practice settings | Slot length, reserved emergency slot count | |
| Personal time block | Label, start, end, weekdays | |
| Date override | Date, adjusted limit, closed full day or closed time range | Covers quick adjust and holidays. |
| Booking | Patient name, phone number, date, slot time, token, status, language, private link identifier, created and updated times | Core record. |
| Emergency entry | Optional name and phone, time added, status | Not counted toward the limit. |
| Queue event | Booking or emergency reference, action, time | Needed for estimates, undo and later reports. |
| Message log | Booking reference, message type, language, delivery status, time | |
| Consent record | Booking reference, notice version, time | |
| Admin user | Login identity | |

**Data rules**

- Patient data is limited to name and phone number.
- Patients are not accounts in MVP. Repeat bookings are linked only by phone number.
- **[ASSUMPTION A-16]** Booking records are kept for 12 months and then anonymized. Retention needs confirmation under D-9.
- Deletion requests are handled manually by the admin in MVP.

## 13. Integrations

| Integration | Use in MVP | Notes |
|---|---|---|
| WhatsApp Business Platform | Confirmation, reschedule, reminder and cancellation messages | **[DECISION D-4]** Needs a verified business account, pre-approved message templates in each language, and has a per-message cost. Approval has lead time, so start early. |
| Google Maps | Directions button opens the clinic location | A link only. No paid maps service is needed in MVP. |
| QR code generation | Doctor's printable QR | Generated inside the product. No external service. |

Not integrated in MVP: SMS, payments, calendar sync, travel-time services, national health ID systems, labs and pharmacies.

## 14. Loading, empty and error states

### General rules

- Every screen shows a visible loading state within 300 ms of an action. Lists use placeholder rows, not a blank page.
- Every error message says what happened and what to do next, in the patient's language, with a retry action where one applies.
- Buttons are disabled while their action is in progress, to prevent double submission.

### Patient screens

| Screen | Loading | Empty | Error |
|---|---|---|---|
| P-1 Booking page | Placeholder for profile and slot list | Fully booked today: message plus next available day. Closed today: message plus next working day. No openings in the booking window: message with clinic phone number if provided. | Invalid QR or unavailable doctor: P-7. No connection: message with retry. |
| P-2 Confirm details | Confirm button shows progress | Not applicable | Invalid phone number: inline message. Slot just taken: message and return to the slot list, refreshed. Booking limit for this number reached: clear message. Too many attempts: ask to wait. Connection lost: safe retry with no duplicate booking. |
| P-3 Booking status | Placeholder for the estimate | Not applicable | Live update lost: show last updated time and "Reconnecting". Link not found: P-7. Booking cancelled by doctor: reason line and "Book again". Past booking: final state and "Book again". WhatsApp message failed: notice asking the patient to save the link. |
| P-4 Reschedule | Placeholder slot list | No other slots: message, current booking is kept | Slot just taken: refresh list. Past cutoff: explain that the booking can no longer be changed. |
| P-5 Cancel | Button shows progress | Not applicable | Failure: booking stays active, retry offered. |

### Doctor screens

| Screen | Loading | Empty | Error |
|---|---|---|---|
| D-1 Sign in | Button shows progress | Not applicable | Wrong credentials or code, expired code, too many attempts. |
| D-2 Setup | Step progress | Not applicable | Missing required fields listed inline. |
| D-3 Today's queue | Placeholder rows | No bookings today: message with a shortcut to My QR. Closed today: message. All visits done: day summary. | Action failed: row returns to its previous state with a retry. Connection lost: banner, and actions are blocked until reconnected so the queue is never wrong. |
| D-4 Schedule and limits | Placeholder form | First time: sensible defaults pre-filled | Overlapping periods or blocks, end before start, zero capacity on a working day (warning, not a block). |
| D-5 Holidays and blocks | Placeholder list | No upcoming blocks | Block affects bookings: confirmation with count (FR-DAY-09). |
| D-6 Profile | Placeholder form | Not applicable | Photo too large or wrong type, invalid map link. |
| D-7 My QR | Placeholder | Profile not approved: QR shown with a "not yet live" note | Download failed: retry. |
| A-1 Doctors list | Placeholder rows | No doctors pending | Action failed: retry. |

## 15. MVP scope and out-of-scope items

### In scope for MVP

- QR booking page with live slot list and quick booking (9.2)
- Estimated turn time range with live updates, directions and clinic details (9.3)
- Daily limit, per-weekday limits, personal time blocks, quick adjust, holiday and hours block (9.4)
- Reserved emergency slots, separate emergency queue, emergency entry, safety notice (9.5)
- Today's queue with done, late and no-show (9.6)
- Doctor profile, schedule setup and printable QR (9.7)
- WhatsApp confirmation and reminder, three languages (9.8)
- Consent and privacy notice, minimal data (9.9)
- Free plan for all, manual doctor approval by admin (9.10, D-6)

### Out of scope for MVP

**Planned for Next** (after real clinics are using the product)

- Time check warning, separate morning and evening limits, waitlist
- Urgent request button, automatic delay message, daily emergency limit
- Live position ("3 patients before you"), leave-now alert, travel time setting, final reminder
- "I'm running late" button, grace time, scan to check in
- Regular walk-in entry (see D-5), follow-up booking
- Multiple doctors per clinic, receptionist login
- SMS fallback, OTP phone check, automated doctor verification, paid plan

**Planned for Later**

- Doctor search, family profiles, visit history
- Skip my turn, share with family
- Reports, fees and payment
- Waiting-room display, printed QR kit
- Data export and delete self-service
- Google reviews link, multi-clinic and chain plans
- Calendar sync, health records, lab and pharmacy integrations

**Not planned**

- Native mobile apps
- Any clinical or medical record features
- Video consultation

## 16. Success criteria

**[DECISION D-10]** These targets are proposed for a 4-week pilot with 5 clinics and need approval.

| Metric | Target |
|---|---|
| Median time from scan to confirmed booking | Under 60 seconds |
| Booking completion rate (confirmed bookings divided by patients who tapped a slot) | At least 70% |
| Estimate accuracy (visits that started inside the range last shown to the patient) | At least 70% |
| No-show rate | Under 15% |
| Double bookings or bookings beyond the daily limit | Zero |
| WhatsApp confirmation delivery rate | At least 95% |
| Doctors still using the product daily in week 4 | At least 4 of 5 |
| Doctors who marked visits in real time on most working days | At least 4 of 5 |

MVP is complete when all MVP requirements in Section 9 pass acceptance, the states in Section 14 are implemented, and the pilot clinics can run a full day without help.

## 17. Assumptions

| ID | Assumption |
|---|---|
| A-1 | First market is India. Times in IST. Patient languages are English, Hindi and Urdu. |
| A-2 | Staff use the doctor's login in MVP. |
| A-3 | Token number equals the slot's position in the day. |
| A-4 | Booking window is today plus 6 days. |
| A-5 | At most 2 active bookings per phone number per doctor per day. |
| A-6 | Estimate rule as described in FR-TURN-02, using slot length as the visit duration. |
| A-7 | Range is plus or minus 10 minutes, rounded to 5 minutes. |
| A-8 | Up to two working periods per day, one shared daily limit. |
| A-9 | Slot length options of 5, 10, 15, 20 or 30 minutes, default 10. |
| A-10 | Reserved emergency slots are spread evenly across the day. |
| A-11 | Unused reserved slots open 60 minutes before their start time. |
| A-12 | One doctor, one clinic, one QR. |
| A-13 | One reminder, 60 minutes before the slot. |
| A-14 | Doctor dashboard in English only. |
| A-15 | Up to 50 doctors and 60 bookings per doctor per day. |
| A-16 | Booking records kept 12 months, then anonymized. |

## 18. Decisions requiring approval

| ID | Decision | Recommendation | Why it matters |
|---|---|---|---|
| D-1 | Booking model: fixed time slots, or a token queue with no fixed times | Fixed time slots with a live estimate, as written in 9.1 | It shapes the database, the API and every patient screen. Changing it later is expensive. |
| D-2 | Phone verification: OTP is listed as Next, so MVP bookings use unverified numbers | Keep OTP out of MVP and rely on FR-BOOK-10 and FR-BOOK-11. Move OTP into MVP if pilot clinics see fake bookings. | Without it, someone can fill a doctor's day with fake bookings, and messages may reach wrong numbers. |
| D-3 | Doctor sign-in method | Phone number with a one-time code | Doctors work on phones and forget passwords. Code delivery has a cost and setup steps. |
| D-4 | WhatsApp provider: direct with Meta, or through a business solution provider | Decide in `integrations.md` after comparing current pricing and approval time | Cost per message and setup time affect launch date and running costs. |
| D-5 | Regular walk-in entry is listed as Next, but emergency entry is in MVP | Move regular walk-in entry into MVP | Many clinics see mostly walk-ins. If they cannot be added, estimates will be wrong, or staff will misuse the emergency entry. |
| D-6 | Doctor onboarding: verification is listed as Next | Manual approval by the admin in MVP, with one simple admin screen | Stops fake doctor profiles without building automated verification. |
| D-7 | Free plan limit: the list says "limited monthly bookings", but the paid plan is Next | No limit during the pilot | A limit with no paid plan to upgrade to would only block pilot clinics. |
| D-8 | Urdu in MVP | Keep it, and budget for right-to-left layout and extra message templates | It adds design and testing work and one more set of WhatsApp templates. |
| D-9 | Legal review of the privacy notice, consent wording and retention period | Have a lawyer review before the pilot | The product stores personal data linked to doctor visits. Current legal requirements must be confirmed. |
| D-10 | Pilot size and success targets in Section 16 | Approve or adjust | These define when MVP is considered successful. |
| D-11 | Late patients: grace time is listed as Next | Use the simple rule in FR-QUEUE-04 for MVP | Keeps the queue workable without building grace timers. |

---

*End of PRD. Other project documents must stay consistent with this file. If they conflict, this file wins until it is updated.*
