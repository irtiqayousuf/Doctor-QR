# API.md: Doctor QR

| | |
|---|---|
| Product | Doctor QR (working name) |
| Document | Complete API specification |
| Depends on | PRD.md v0.1, ARCHITECTURE.md v0.1, BACKEND.md v0.1 |
| Version | 0.1 (draft) |
| Date | 2 December 2026 |

**How to read this document**

- Order of authority: PRD.md, then ARCHITECTURE.md, then this file.
- DATABASE.md did not exist when this was written. The data model comes from BACKEND.md Section 3.
- Requirement IDs (FR-BOOK-03) refer to PRD.md.
- **[API ASSUMPTION AP-n]** marks a value chosen here that the owner may change. They are listed in Section 16.
- This API serves the product's own web pages. It is not a public API for third parties.

---

## 1. Base URL and versioning

| Environment | Base URL |
|---|---|
| Local | `http://localhost:3000/api/v1` |
| Staging | `https://{staging-domain}/api/v1` |
| Production | `https://{production-domain}/api/v1` |

- All paths in Sections 5 to 8 are relative to the base URL.
- Hooks and jobs are not versioned and live at `/api/hooks/...` and `/api/jobs/...`.
- The version is in the path. `/v1` stays backward compatible: fields may be added, never removed or renamed.
- A breaking change needs `/v2`, with `/v1` kept running until all pages have moved.
- Clients must ignore response fields they do not recognize.

## 2. Conventions

### 2.1 Format

| Topic | Rule |
|---|---|
| Transport | HTTPS only in staging and production |
| Request body | JSON, `Content-Type: application/json`, UTF-8. The photo upload is the only exception. |
| Response body | JSON, except QR download and `204` responses |
| Field names | `camelCase` |
| Unknown request fields | Rejected with `400 invalid_input` |
| Empty values | `null`, never an empty string |
| Caching | Every response has `Cache-Control: no-store` |
| Request ID | Every response has an `X-Request-Id` header. Quote it when reporting a problem. |

### 2.2 Dates and times

| Kind | Format | Example | Meaning |
|---|---|---|---|
| Clinic date | `YYYY-MM-DD` | `2026-12-03` | A calendar day in India (IST) |
| Clinic time | `HH:mm`, 24-hour | `10:40` | A time of day in IST |
| Moment | ISO 8601 with offset | `2026-12-03T10:40:00+05:30` | An exact instant |
| Weekday | Integer 1 to 7 | `1` | 1 is Monday, 7 is Sunday |

The API always sends 24-hour times. The pages convert to 12-hour for display.

### 2.3 Standard success shapes

- A single resource is returned under a named key: `{ "booking": { ... } }`.
- A list is returned as `{ "items": [ ... ], "nextCursor": "..." }` when paginated, or under a named key when not.

### 2.4 Standard error shape

Every error, from every endpoint, has this shape:

```json
{
  "error": {
    "code": "slot_taken",
    "message": "That time was just taken. Pick another time.",
    "fields": null,
    "requestId": "req_8f3a1c"
  }
}
```

| Field | Notes |
|---|---|
| `code` | Stable, machine-readable. The pages choose the translated text from this. |
| `message` | Plain English, for developers and logs. Not shown to patients directly. |
| `fields` | For `invalid_input` only: an object mapping field names to a reason code. Otherwise `null`. |
| `requestId` | Same value as the `X-Request-Id` header |

Validation error example:

```json
{
  "error": {
    "code": "invalid_input",
    "message": "Some fields are not valid.",
    "fields": {
      "phone": "invalid_phone",
      "name": "too_short"
    },
    "requestId": "req_1b72e0"
  }
}
```

## 3. Authentication and authorization

### 3.1 Access levels

| Level | Who | Credential | Used by |
|---|---|---|---|
| `public` | Anyone | None | Booking page |
| `token` | Anyone holding a booking link | The `bookingToken` in the path | Booking status, reschedule, cancel |
| `doctor` | A signed-in doctor | Session cookie | Doctor pages |
| `admin` | A signed-in admin | Session cookie, role `admin` | Admin page |
| `hook` | WhatsApp, auth provider | Request signature or shared secret | Section 9 |
| `job` | Scheduler | `Authorization: Bearer {CRON_SECRET}` | Section 9 |

### 3.2 Sign-in

Sign-in, code verification, session refresh and sign-out are handled by the auth provider's SDK, not by endpoints in this document (ARCHITECTURE.md Section 10).

1. The doctor enters a phone number. The SDK asks the auth provider for a one-time code.
2. The provider calls `POST /api/hooks/auth-sms`, which delivers the code over WhatsApp.
3. The doctor enters the code. The SDK verifies it and sets the session cookies.
4. On the first authenticated request, the server creates the doctor's account records.

Session cookies are `HttpOnly`, `Secure` and `SameSite=Lax`. They are sent automatically by the browser. API clients never read or set them.

### 3.3 Authorization rules

1. Doctor endpoints act on **the signed-in doctor only**. No doctor endpoint accepts a doctor ID. The doctor is taken from the session.
2. A booking that belongs to another doctor is reported as `404 booking_not_found`, never `403`, so its existence is not revealed.
3. A `doctor` session calling an admin endpoint gets `403 not_allowed`.
4. A doctor whose profile is not yet approved can use all doctor endpoints. Only the public booking endpoints are closed until approval.
5. A booking token grants: read that booking, reschedule it, cancel it. Nothing else.
6. No `public` or `token` endpoint ever returns a patient's phone number, or another patient's name.

### 3.4 Protection against cross-site requests

For every `POST`, `PUT`, `PATCH` and `DELETE` on `doctor` and `admin` endpoints:

- The `Origin` header must match the app's own origin. Otherwise `403 not_allowed`.
- The content type must be `application/json` (or `multipart/form-data` for the photo upload).

## 4. Endpoint list

### 4.1 Public booking

| Method | Path | Purpose | Access |
|---|---|---|---|
| GET | `/doctors/{doctorCode}` | Doctor's public profile and clinic details | public |
| GET | `/doctors/{doctorCode}/days` | Availability summary for each day in the booking window | public |
| GET | `/doctors/{doctorCode}/slots` | Open slots for one date | public |
| POST | `/doctors/{doctorCode}/bookings` | Create a booking | public |

### 4.2 Booking by token

| Method | Path | Purpose | Access |
|---|---|---|---|
| GET | `/bookings/{bookingToken}` | Booking status and live turn time | token |
| POST | `/bookings/{bookingToken}/reschedule` | Move the booking to another slot | token |
| POST | `/bookings/{bookingToken}/cancel` | Cancel the booking | token |

### 4.3 Doctor

| Method | Path | Purpose | Access |
|---|---|---|---|
| GET | `/doctor/profile` | Own profile, clinic and approval status | doctor |
| PATCH | `/doctor/profile` | Update profile, clinic or onboarding progress | doctor |
| POST | `/doctor/profile/photo` | Upload a profile photo | doctor |
| POST | `/doctor/onboarding/submit` | Send the profile for approval | doctor |
| GET | `/doctor/schedule` | Working hours, limits, personal time, capacity preview | doctor |
| PUT | `/doctor/schedule` | Replace the whole schedule | doctor |
| GET | `/doctor/queue` | The queue for a date | doctor |
| POST | `/doctor/bookings/{bookingId}/mark` | Mark a visit done, late or no-show | doctor |
| POST | `/doctor/bookings/{bookingId}/undo` | Undo the last mark | doctor |
| POST | `/doctor/emergencies` | Add an emergency patient | doctor |
| PUT | `/doctor/days/{date}/limit` | Quick adjust: set the limit for one date | doctor |
| GET | `/doctor/closures` | List upcoming closures | doctor |
| POST | `/doctor/closures/preview` | Count bookings a closure would cancel | doctor |
| POST | `/doctor/closures` | Close a day or hours | doctor |
| DELETE | `/doctor/closures/{closureId}` | Remove an upcoming closure | doctor |
| GET | `/doctor/qr` | Download the QR code | doctor |

### 4.4 Admin

| Method | Path | Purpose | Access |
|---|---|---|---|
| GET | `/admin/doctors` | List doctors, filtered by status | admin |
| POST | `/admin/doctors/{doctorId}/approve` | Approve a doctor | admin |
| POST | `/admin/doctors/{doctorId}/suspend` | Suspend a doctor | admin |
| GET | `/admin/messages` | List messages, filtered by status | admin |

### 4.5 Hooks and jobs (outside `/v1`)

| Method | Path | Purpose | Access |
|---|---|---|---|
| GET | `/api/hooks/whatsapp` | Webhook setup handshake | hook |
| POST | `/api/hooks/whatsapp` | Message delivery results | hook |
| POST | `/api/hooks/auth-sms` | Deliver a sign-in code | hook |
| POST | `/api/jobs/run` | Run scheduled work | job |

## 5. Public booking endpoints

Errors common to all four: `404 doctor_unavailable` when the code is unknown or the doctor is not approved, and `429 rate_limited`.

### 5.1 GET `/doctors/{doctorCode}`

Returns what the booking page needs to show (FR-BOOK-02, FR-EMG-08, FR-EMG-09).

**Path parameters**

| Name | Type | Rule |
|---|---|---|
| `doctorCode` | string | Exactly 8 characters |

**Response `200`**

```json
{
  "doctor": {
    "code": "demo0001",
    "name": "Dr. Aisha Khan",
    "speciality": "Child specialist",
    "photoUrl": "https://{storage-domain}/doctor-photos/7c1e.webp"
  },
  "clinic": {
    "name": "City Clinic",
    "address": "Lal Chowk, Srinagar",
    "mapUrl": "https://maps.app.goo.gl/example",
    "landmark": "Next to the pharmacy",
    "floor": "Second floor",
    "parking": "Behind the building",
    "entryGate": null
  },
  "emergencyContacts": [
    { "label": "Ambulance", "phone": "108" }
  ],
  "bookingWindow": { "from": "2026-12-02", "to": "2026-12-08" }
}
```

`photoUrl` and the clinic detail lines may be `null`.

### 5.2 GET `/doctors/{doctorCode}/days`

One entry per day in the booking window, for the day tabs (FR-BOOK-03, FR-BOOK-05).

**Response `200`**

```json
{
  "days": [
    { "date": "2026-12-02", "status": "open", "openCount": 8 },
    { "date": "2026-12-03", "status": "open", "openCount": 12 },
    { "date": "2026-12-04", "status": "full", "openCount": 0 },
    { "date": "2026-12-05", "status": "closed", "openCount": 0 }
  ],
  "nextOpenDate": "2026-12-02"
}
```

| Field | Notes |
|---|---|
| `status` | `open`: at least one slot can be booked now. `full`: the limit is reached or no slots remain. `closed`: not a working day, limit is 0, or closed for the whole day. |
| `nextOpenDate` | The first date with status `open`, or `null` if none in the window |

### 5.3 GET `/doctors/{doctorCode}/slots`

Open slots for one date. Only bookable slots are returned (FR-BOOK-04).

**Query parameters**

| Name | Required | Rule |
|---|---|---|
| `date` | Yes | Clinic date inside the booking window |

**Response `200`**

```json
{
  "date": "2026-12-03",
  "status": "open",
  "openCount": 3,
  "slots": [
    { "time": "10:40", "tokenNumber": 5, "period": "morning" },
    { "time": "12:30", "tokenNumber": 13, "period": "afternoon" },
    { "time": "13:10", "tokenNumber": 17, "period": "afternoon" }
  ],
  "nextOpenDate": "2026-12-03"
}
```

| Field | Notes |
|---|---|
| `period` | `morning` before 12:00, `afternoon` from 12:00 to 16:59, `evening` from 17:00 |
| `slots` | Sorted by time. Empty when `status` is `full` or `closed`. |

**Errors**: `400 invalid_input`, `400 invalid_date`.

### 5.4 POST `/doctors/{doctorCode}/bookings`

Creates a booking (FR-BOOK-06 to FR-BOOK-11).

**Request body**

| Field | Type | Required | Rule |
|---|---|---|---|
| `date` | string | Yes | Clinic date inside the booking window |
| `slotTime` | string | Yes | Clinic time. Must be an open slot. |
| `name` | string | Yes | 2 to 60 characters after trimming |
| `phone` | string | Yes | Indian mobile number. Accepts 10 digits, with or without `+91`, `91` or a leading `0`. |
| `language` | string | Yes | `en`, `hi` or `ur` |
| `consentAccepted` | boolean | Yes | Must be `true` |
| `requestKey` | string | Yes | A UUID created by the browser once per booking attempt |

**Example request**

```http
POST /api/v1/doctors/demo0001/bookings
Content-Type: application/json

{
  "date": "2026-12-03",
  "slotTime": "10:40",
  "name": "Rahul Sharma",
  "phone": "9000000001",
  "language": "en",
  "consentAccepted": true,
  "requestKey": "3f0e8a52-6f0b-4c0e-9c56-2f1f0a4d9b11"
}
```

**Response `201`**: a new booking was created. The body is `{ "booking": Booking }`. See Section 6.1 for the `Booking` object.

**Response `200`**: the same `requestKey` was sent before. The original booking is returned and nothing new is created.

**Errors**

| Status | Code | When |
|---|---|---|
| 400 | `invalid_input` | A field fails validation, or consent is not accepted |
| 400 | `invalid_date` | Date outside the booking window |
| 404 | `doctor_unavailable` | Unknown or unapproved doctor |
| 409 | `slot_taken` | The slot is no longer open |
| 409 | `day_full` | The daily limit was reached |
| 409 | `phone_limit_reached` | This phone already has 2 active bookings with this doctor that day |
| 429 | `rate_limited` | Too many attempts |

**Client rules**

- Create `requestKey` when the confirm screen opens. Reuse it for every retry of that attempt.
- On a network failure or timeout, retry with the same key. A duplicate booking cannot result.
- On `slot_taken`, reload the slot list and create a new `requestKey` for the next attempt.

## 6. Booking-by-token endpoints

Errors common to all three: `404 booking_not_found` and `429 rate_limited`.

### 6.1 The `Booking` object

```json
{
  "token": "Zk3vQ9xT1mB7cR2nL8pW4sY6aD0fH5jE",
  "status": "booked",
  "date": "2026-12-03",
  "slotTime": "10:40",
  "tokenNumber": 5,
  "patientName": "Rahul Sharma",
  "language": "en",
  "estimate": {
    "from": "2026-12-03T10:30:00+05:30",
    "to": "2026-12-03T10:50:00+05:30"
  },
  "updatedAt": "2026-12-02T16:05:12+05:30",
  "canChange": true,
  "confirmationMessage": "sent",
  "doctor": {
    "code": "demo0001",
    "name": "Dr. Aisha Khan",
    "speciality": "Child specialist",
    "photoUrl": null
  },
  "clinic": {
    "name": "City Clinic",
    "address": "Lal Chowk, Srinagar",
    "mapUrl": "https://maps.app.goo.gl/example",
    "landmark": "Next to the pharmacy",
    "floor": "Second floor",
    "parking": "Behind the building",
    "entryGate": null
  }
}
```

| Field | Notes |
|---|---|
| `token` | The booking token. The booking link is `{APP_URL}/b/{token}`. |
| `status` | `booked`, `late`, `done`, `no_show`, `cancelled_by_patient`, `cancelled_by_doctor` |
| `tokenNumber` | The slot's position in the day (FR-MODEL-04) |
| `estimate` | The turn time range (FR-TURN-01 to FR-TURN-03). `null` when the status is not `booked`. |
| `updatedAt` | When this response was calculated. Shown as "Updated ... ago". |
| `canChange` | `true` while the patient may still reschedule or cancel (FR-BOOK-12) |
| `confirmationMessage` | `pending`, `sent`, `delivered` or `failed`. On `failed`, the page asks the patient to save the link (FR-MSG-05). |

The patient's phone number is never included.

### 6.2 GET `/bookings/{bookingToken}`

Returns the booking with a freshly calculated estimate. The status page polls this every 20 seconds (FR-TURN-04).

**Path parameters**

| Name | Type | Rule |
|---|---|---|
| `bookingToken` | string | Exactly 32 URL-safe characters |

**Response `200`**: `{ "booking": Booking }`

**Client rules**

- Poll every 20 seconds while the tab is visible. Stop when `status` is anything other than `booked` or `late`.
- To show "Moved 15 minutes later", compare `estimate.from` with the previous response.
- On a failed poll, keep showing the last data, show the reconnecting state, and retry after 5, 10, 20 and then 40 seconds.

### 6.3 POST `/bookings/{bookingToken}/reschedule`

**Request body**

| Field | Type | Required | Rule |
|---|---|---|---|
| `date` | string | Yes | Clinic date inside the booking window |
| `slotTime` | string | Yes | An open slot on that date |

**Response `200`**: `{ "booking": Booking }` with the new date, time and token number. The `token` does not change (FR-BOOK-13).

**Errors**: `400 invalid_input`, `400 invalid_date`, `409 past_cutoff`, `409 slot_taken`, `409 day_full`.

### 6.4 POST `/bookings/{bookingToken}/cancel`

No request body.

**Response `200`**: `{ "booking": Booking }` with status `cancelled_by_patient`.

**Errors**: `409 past_cutoff`.

Calling cancel on a booking that is already cancelled by the patient returns `200` with the same booking.

## 7. Doctor endpoints

Errors common to all: `401 not_signed_in`, `403 not_allowed`, `429 rate_limited`.

### 7.1 GET `/doctor/profile`

**Response `200`**

```json
{
  "doctor": {
    "id": "0b6f4a0e-2f8e-4a53-9d0b-5c1d1a2e7f10",
    "code": "demo0001",
    "name": "Dr. Aisha Khan",
    "speciality": "Child specialist",
    "registrationNumber": "JK-12345",
    "photoUrl": null,
    "approvalStatus": "approved",
    "onboardingStep": 6,
    "bookingUrl": "https://{production-domain}/d/demo0001"
  },
  "clinic": {
    "name": "City Clinic",
    "address": "Lal Chowk, Srinagar",
    "mapUrl": "https://maps.app.goo.gl/example",
    "landmark": "Next to the pharmacy",
    "floor": "Second floor",
    "parking": "Behind the building",
    "entryGate": null
  },
  "emergencyContacts": [
    { "id": "c2a1...", "label": "Ambulance", "phone": "108" }
  ]
}
```

| Field | Notes |
|---|---|
| `approvalStatus` | `draft`, `pending`, `approved`, `suspended` |
| `onboardingStep` | 1 to 5 while onboarding, 6 once submitted |
| `clinic` | `null` until onboarding step 2 is saved |

### 7.2 PATCH `/doctor/profile`

Updates only the fields sent. Used by the profile screen and by each onboarding step.

**Request body** (all top-level fields optional)

| Field | Type | Rule |
|---|---|---|
| `doctor.name` | string | 2 to 80 characters |
| `doctor.speciality` | string | 2 to 80 characters |
| `doctor.registrationNumber` | string | 3 to 40 characters |
| `clinic.name` | string | 2 to 120 characters |
| `clinic.address` | string | 5 to 300 characters |
| `clinic.mapUrl` | string or null | An `https` Google Maps link |
| `clinic.landmark`, `clinic.floor`, `clinic.parking`, `clinic.entryGate` | string or null | Up to 120 characters each |
| `emergencyContacts` | array | Replaces the whole list. Up to 5 items, each with `label` (2 to 40 characters) and `phone` (3 to 13 digits, optional leading `+`). |
| `onboardingStep` | integer | 1 to 5. Can only move forward by one step, and only when that step's required fields are present. |

**Response `200`**: same shape as `GET /doctor/profile`.

**Errors**: `400 invalid_input`.

`code`, `approvalStatus` and `photoUrl` cannot be changed through this endpoint.

### 7.3 POST `/doctor/profile/photo`

See Section 11 for file rules.

**Request**: `multipart/form-data` with one file field named `photo`.

**Response `200`**

```json
{ "photoUrl": "https://{storage-domain}/doctor-photos/7c1e.webp" }
```

**Errors**: `400 invalid_input` (no file), `413 file_too_large`, `415 unsupported_file_type`.

### 7.4 POST `/doctor/onboarding/submit`

Sends the profile for approval (PRD J4). No request body.

**Response `200`**

```json
{ "approvalStatus": "pending" }
```

**Errors**: `400 invalid_input` with `fields` naming each missing item, for example `{ "clinic.address": "required", "schedule": "no_working_days" }`.

Calling it when the status is already `pending` or `approved` returns `200` with the current status.

### 7.5 GET `/doctor/schedule`

**Response `200`**

```json
{
  "slotLengthMinutes": 10,
  "reservedEmergencySlots": 3,
  "days": [
    {
      "weekday": 1,
      "periods": [ { "start": "10:00", "end": "14:00" } ],
      "maxBookings": 30,
      "capacity": { "slots": 21, "reserved": 3, "bookable": 18 }
    },
    {
      "weekday": 7,
      "periods": [],
      "maxBookings": 0,
      "capacity": { "slots": 0, "reserved": 0, "bookable": 0 }
    }
  ],
  "personalTime": [
    {
      "id": "e91b...",
      "label": "Lunch",
      "start": "12:00",
      "end": "12:30",
      "weekdays": [1, 2, 3, 4, 5, 6]
    }
  ]
}
```

| Field | Notes |
|---|---|
| `days` | Always 7 entries, weekday 1 to 7 |
| `capacity.slots` | Slots generated after removing personal time |
| `capacity.bookable` | The lower of `maxBookings` and `slots − reserved` (FR-MODEL-02, FR-DAY-07) |

### 7.6 PUT `/doctor/schedule`

Replaces the whole schedule. Send the complete object every time.

**Request body**

| Field | Type | Rule |
|---|---|---|
| `slotLengthMinutes` | integer | One of 5, 10, 15, 20, 30 |
| `reservedEmergencySlots` | integer | 0 to 5 |
| `days` | array | Exactly 7 items, one per weekday |
| `days[].weekday` | integer | 1 to 7, each once |
| `days[].periods` | array | 0 to 2 items. `start` before `end`. Periods on one day must not overlap. |
| `days[].maxBookings` | integer | 0 to 200 |
| `personalTime` | array | 0 to 10 items |
| `personalTime[].label` | string | 1 to 40 characters |
| `personalTime[].start`, `end` | string | Clinic times, `start` before `end` |
| `personalTime[].weekdays` | array | At least one weekday |

`capacity` and `personalTime[].id` are ignored if sent.

**Response `200`**: same shape as `GET /doctor/schedule`, with new capacity values.

**Errors**: `400 invalid_input`.

Existing bookings are never changed by this call (FR-DAY-10).

### 7.7 GET `/doctor/queue`

**Query parameters**

| Name | Required | Rule |
|---|---|---|
| `date` | No | Clinic date. Defaults to today. From 30 days in the past to the end of the booking window. |

**Response `200`** (the `Queue` object)

```json
{
  "date": "2026-12-02",
  "isToday": true,
  "updatedAt": "2026-12-02T11:38:05+05:30",
  "summary": {
    "bookedCount": 18,
    "limit": 30,
    "weekdayLimit": 30,
    "limitOverridden": false,
    "status": "open"
  },
  "emergencies": [
    {
      "id": "a41c...",
      "source": "emergency",
      "status": "booked",
      "patientName": null,
      "patientPhone": null,
      "slotTime": null,
      "tokenNumber": null,
      "estimate": { "from": "2026-12-02T11:38:00+05:30", "to": "2026-12-02T11:50:00+05:30" },
      "addedAt": "2026-12-02T11:02:00+05:30",
      "canUndo": false
    }
  ],
  "next": {
    "id": "5d2e...",
    "source": "online",
    "status": "booked",
    "patientName": "Rahul Sharma",
    "patientPhone": "+919000000001",
    "slotTime": "11:40",
    "tokenNumber": 7,
    "estimate": { "from": "2026-12-02T11:40:00+05:30", "to": "2026-12-02T12:00:00+05:30" },
    "addedAt": "2026-12-01T19:12:44+05:30",
    "canUndo": false
  },
  "waiting": [],
  "late": [],
  "seen": [],
  "cancelled": []
}
```

| Field | Notes |
|---|---|
| `summary.bookedCount` | Bookings that count toward the limit: not cancelled, not emergency |
| `summary.limit` | The limit in force for this date |
| `summary.status` | `open`, `full` or `closed` |
| `emergencies` | Waiting emergency patients, oldest first (FR-EMG-05) |
| `next` | The patient to call next, or `null`. This item does not also appear in `waiting`. |
| `waiting` | Other `booked` patients in slot order |
| `late` | Patients marked late (FR-QUEUE-04) |
| `seen` | `done` and `no_show`, most recent first |
| `cancelled` | Cancelled bookings, for reference |
| `canUndo` | `true` while the last mark on this item can still be undone |
| `patientName` | `null` for an emergency entered without a name, and for anonymized bookings |

For dates other than today, `next` is `null` and all `booked` patients are in `waiting`.

### 7.8 POST `/doctor/bookings/{bookingId}/mark`

**Path parameters**

| Name | Type | Rule |
|---|---|---|
| `bookingId` | string | UUID |

**Request body**

| Field | Type | Rule |
|---|---|---|
| `action` | string | `done`, `late` or `no_show` |

**Response `200`**: the updated `Queue` for that booking's date.

**Errors**

| Status | Code | When |
|---|---|---|
| 400 | `invalid_input` | Unknown action |
| 404 | `booking_not_found` | No such booking for this doctor |
| 409 | `invalid_transition` | Not allowed from the current status. Emergency entries accept `done` only. |

Allowed changes: `booked` to `done`, `late` or `no_show`. `late` to `done` or `no_show`.

### 7.9 POST `/doctor/bookings/{bookingId}/undo`

Reverses the most recent mark on this booking (FR-QUEUE-03). No request body.

**Response `200`**: the updated `Queue`.

**Errors**: `404 booking_not_found`, `409 invalid_transition` when there is nothing to undo or the undo window has passed.

### 7.10 POST `/doctor/emergencies`

Adds an emergency patient to today's queue (FR-EMG-04).

**Request body** (may be an empty object)

| Field | Type | Required | Rule |
|---|---|---|---|
| `name` | string | No | 2 to 60 characters |
| `phone` | string | No | Indian mobile number |

**Response `201`**: the updated `Queue` for today.

**Errors**: `400 invalid_input`.

### 7.11 PUT `/doctor/days/{date}/limit`

Quick adjust (FR-DAY-05, FR-DAY-06).

**Path parameters**

| Name | Type | Rule |
|---|---|---|
| `date` | string | Clinic date, from today to the end of the booking window |

**Request body**

| Field | Type | Rule |
|---|---|---|
| `limit` | integer or null | 0 to 200. `null` removes the override and returns to the weekday limit. |

**Response `200`**: the updated `Queue` for that date.

**Errors**: `400 invalid_input`, `400 invalid_date`.

A limit below the current `bookedCount` is accepted. Existing bookings stay and new ones stop.

### 7.12 GET `/doctor/closures`

Upcoming closures, from today onward, sorted by date then start time.

**Response `200`**

```json
{
  "closures": [
    { "id": "9f20...", "date": "2026-12-06", "wholeDay": true, "startTime": null, "endTime": null },
    { "id": "1b7d...", "date": "2026-12-09", "wholeDay": false, "startTime": "12:00", "endTime": "14:00" }
  ]
}
```

### 7.13 POST `/doctor/closures/preview`

Reports how many bookings a closure would cancel. Changes nothing.

**Request body**

| Field | Type | Required | Rule |
|---|---|---|---|
| `date` | string | Yes | Today or later, up to 365 days ahead |
| `startTime` | string or null | No | Send both times, or neither for a whole day |
| `endTime` | string or null | No | Later than `startTime` |

**Response `200`**

```json
{ "affectedBookings": 6 }
```

### 7.14 POST `/doctor/closures`

Closes a day or hours, cancels affected bookings and messages each patient (FR-DAY-08, FR-DAY-09).

**Request body**: the same fields as preview, plus:

| Field | Type | Required | Rule |
|---|---|---|---|
| `confirmedCount` | integer | Yes | The `affectedBookings` number the doctor saw and confirmed |

**Response `201`**

```json
{
  "closure": { "id": "9f20...", "date": "2026-12-06", "wholeDay": true, "startTime": null, "endTime": null },
  "cancelledBookings": 6
}
```

**Errors**

| Status | Code | When |
|---|---|---|
| 400 | `invalid_input` | Bad date or times |
| 409 | `closure_count_changed` | The number of affected bookings is no longer `confirmedCount`. The error's `fields` contains `{ "affectedBookings": 7 }`. Show the confirm dialog again with the new number. |

### 7.15 DELETE `/doctor/closures/{closureId}`

Removes an upcoming closure. Bookings that were cancelled by it are not restored.

**Response `204`**: no body.

**Errors**: `404 not_found`.

### 7.16 GET `/doctor/qr`

See Section 11 for download details.

**Query parameters**

| Name | Required | Rule |
|---|---|---|
| `format` | No | `svg` (default) or `png` |
| `download` | No | `1` to receive the file as an attachment |

**Response `200`**: the image file. The QR contains `{APP_URL}/d/{doctorCode}` and nothing else.

## 8. Admin endpoints

Errors common to all: `401 not_signed_in`, `403 not_allowed`.

### 8.1 GET `/admin/doctors`

**Query parameters**

| Name | Required | Rule |
|---|---|---|
| `status` | No | `draft`, `pending`, `approved` or `suspended`. Default `pending`. |
| `cursor` | No | From a previous response |
| `limit` | No | 1 to 100. Default 50. |

**Response `200`**

```json
{
  "items": [
    {
      "id": "0b6f4a0e-2f8e-4a53-9d0b-5c1d1a2e7f10",
      "code": "demo0002",
      "name": "Dr. Imran Dar",
      "speciality": "General physician",
      "registrationNumber": "JK-67890",
      "clinicName": "Dar Clinic",
      "clinicAddress": "Rajbagh, Srinagar",
      "approvalStatus": "pending",
      "createdAt": "2026-12-01T09:14:00+05:30",
      "approvedAt": null
    }
  ],
  "nextCursor": null
}
```

Sorted by `createdAt`, oldest first, so the longest-waiting doctor is at the top.

### 8.2 POST `/admin/doctors/{doctorId}/approve`

No request body. Allowed from `pending` or `suspended`.

**Response `200`**: `{ "doctor": { ...same fields as a list item... } }`

**Errors**: `404 not_found`, `409 invalid_transition` (for example, approving a `draft`).

### 8.3 POST `/admin/doctors/{doctorId}/suspend`

No request body. Allowed from `approved`. The public booking page becomes unavailable at once. Existing bookings are not cancelled (BACKEND.md BD-4).

**Response `200`**: `{ "doctor": { ... } }`

**Errors**: `404 not_found`, `409 invalid_transition`.

### 8.4 GET `/admin/messages`

**Query parameters**

| Name | Required | Rule |
|---|---|---|
| `status` | No | `pending`, `sent`, `delivered` or `failed`. Default `failed`. |
| `cursor` | No | From a previous response |
| `limit` | No | 1 to 100. Default 50. |

**Response `200`**

```json
{
  "items": [
    {
      "id": "77aa...",
      "type": "confirmation",
      "language": "ur",
      "status": "failed",
      "attempts": 5,
      "lastError": "131026",
      "doctorName": "Dr. Aisha Khan",
      "createdAt": "2026-12-02T10:02:00+05:30"
    }
  ],
  "nextCursor": null
}
```

Sorted by `createdAt`, newest first. Phone numbers, patient names and message contents are never returned.

## 9. Webhooks, hooks and jobs

These endpoints are called by other systems, not by the product's pages. They do not use the standard error body. They answer with a status code and a minimal body.

### 9.1 GET `/api/hooks/whatsapp`

The one-time handshake the messaging provider performs when the webhook is registered.

| Query parameter | Meaning |
|---|---|
| `hub.mode` | Must be `subscribe` |
| `hub.verify_token` | Must equal `WHATSAPP_WEBHOOK_VERIFY_TOKEN` |
| `hub.challenge` | A value to echo back |

**Response `200`**: the `hub.challenge` value as plain text. **`403`** if the token does not match.

### 9.2 POST `/api/hooks/whatsapp`

Receives delivery results for messages.

| Requirement | Detail |
|---|---|
| Signature | The `X-Hub-Signature-256` header is checked against the raw request body using the app secret. Invalid or missing: `401`, and the body is not read. |
| Processing | Each status update is matched to a message by the provider's message ID. `delivered` and `failed` update the message. Unknown IDs and other event types are ignored. |
| Response | `200` with an empty body, returned quickly. The provider retries on any other status. |
| Repeats | The provider may send the same event more than once. Processing is safe to repeat. |

### 9.3 POST `/api/hooks/auth-sms`

Called by the auth provider to deliver a sign-in code.

| Requirement | Detail |
|---|---|
| Verification | The request signature is checked with `AUTH_HOOK_SECRET`. Invalid: `401`. |
| Action | The code is sent to the phone number as a WhatsApp authentication message |
| Storage | The code is never stored or logged |
| Response | `200` on success. `500` if sending failed, so the provider reports the failure to the user. |

The request body format is defined by the auth provider and must be confirmed at setup (ARCHITECTURE.md V-1).

### 9.4 POST `/api/jobs/run`

Runs scheduled work: creates reminders, sends pending messages, anonymizes old bookings, cleans rate-limit counters.

**Request header**: `Authorization: Bearer {CRON_SECRET}`. Missing or wrong: `401`.

**Response `200`**

```json
{
  "remindersCreated": 4,
  "messagesSent": 6,
  "messagesFailed": 0,
  "bookingsAnonymized": 0
}
```

Called every 5 minutes. Safe to call more often, and safe if two runs overlap.

### 9.5 Outgoing webhooks

The product sends no webhooks to third parties in MVP.

## 10. Pagination, filtering and sorting

| Topic | Rule |
|---|---|
| Paginated endpoints | `GET /admin/doctors` and `GET /admin/messages` only |
| Method | Cursor-based. Send `cursor` from the previous response's `nextCursor`. |
| End of list | `nextCursor` is `null` |
| Page size | `limit`, 1 to 100, default 50 |
| Cursor | An opaque string. Clients must not build or change it. A bad cursor returns `400 invalid_input`. |
| Filtering | The `status` parameter on the two admin lists, and `date` on slots and queue |
| Sorting | Fixed for each endpoint and stated in its section. There is no sort parameter. |
| Not paginated | Slots, days, queue and closures. Each is small by nature: a day has at most a few dozen bookings. |

## 11. File upload and download

### 11.1 Upload: doctor photo

| Topic | Rule |
|---|---|
| Endpoint | `POST /doctor/profile/photo` |
| Format | `multipart/form-data`, field `photo`, one file |
| Accepted types | JPEG, PNG, WebP. Checked from the file's content, not its name or declared type. |
| Maximum size | 5 MB |
| Processing | Cropped to a centered square, resized to 400 by 400, location data and other metadata removed |
| Storage | Saved under a generated name. The original file name is discarded. |
| Replacing | A new upload replaces the old photo |
| Result | A public URL in `photoUrl`. Doctor photos are public by design, because they appear on the booking page. |

### 11.2 Download: QR code

| Topic | Rule |
|---|---|
| Endpoint | `GET /doctor/qr` |
| `format=svg` | `Content-Type: image/svg+xml`. Best for printing at any size. |
| `format=png` | `Content-Type: image/png`, 1024 by 1024 |
| `download=1` | Adds `Content-Disposition: attachment; filename="doctor-qr-{doctorCode}.svg"` (or `.png`) |
| Content | Black on white, with a clear margin, encoding only the booking page URL |

The printable sheet with the doctor's name and the three-language line (DESIGN.md Section 13.2) is laid out by the page using this image.

## 12. Rate limiting

**[AP-1]** These values are starting points and should be reviewed after the pilot.

| Endpoint group | Limit | Counted by |
|---|---|---|
| Public `GET` (profile, days, slots) | 60 per minute | Network address |
| Create booking | 20 per 10 minutes | Network address |
| Create booking | 3 per hour | Phone number |
| Booking status | 12 per minute | Booking token |
| Reschedule and cancel | 5 per 10 minutes | Booking token |
| Doctor endpoints | 120 per minute | Signed-in user |
| Admin endpoints | 120 per minute | Signed-in user |
| Photo upload | 10 per hour | Signed-in user |
| Sign-in codes | Set in the auth provider | Phone number |

The per-address limit on booking is deliberately loose. Many patients in one clinic can share one network address through clinic Wi-Fi or a mobile carrier. The per-phone limit and the 2-bookings-per-day rule (FR-BOOK-10) do the real work against abuse.

**When a limit is exceeded**

```http
HTTP/1.1 429 Too Many Requests
Retry-After: 240
Content-Type: application/json

{
  "error": {
    "code": "rate_limited",
    "message": "Too many attempts. Try again in a few minutes.",
    "fields": { "retryAfterSeconds": 240 },
    "requestId": "req_c41d9a"
  }
}
```

Clients must wait for `Retry-After` seconds before trying again and must not retry automatically in a loop.

## 13. Validation rules

### 13.1 Field rules used across endpoints

| Field | Rule | Reason codes |
|---|---|---|
| Patient name | Trimmed, repeated spaces collapsed. 2 to 60 characters. Letters of any script, spaces, dots, hyphens, apostrophes. | `required`, `too_short`, `too_long`, `invalid_characters` |
| Phone | After removing spaces, hyphens and a leading `+91`, `91` or `0`: 10 digits starting with 6, 7, 8 or 9 | `required`, `invalid_phone` |
| Clinic date | A real date in `YYYY-MM-DD` | `required`, `invalid_format` |
| Clinic time | `HH:mm`, 00:00 to 23:59 | `required`, `invalid_format` |
| Time pair | Start before end | `end_before_start` |
| Periods | No overlap on one day, at most 2 | `overlap`, `too_many` |
| Language | `en`, `hi`, `ur` | `invalid_value` |
| Request key | UUID | `required`, `invalid_format` |
| Consent | Must be `true` | `consent_required` |
| Map link | `https`, host on the Google Maps allowlist | `invalid_url` |
| Free text | Trimmed, control characters removed, within the stated length | `too_long`, `too_short` |
| Integers | Whole numbers within the stated range | `out_of_range`, `invalid_format` |
| UUID path parameters | Valid UUID, otherwise `404` | Not applicable |

### 13.2 General rules

- Validation happens on the server for every request, whatever the page already checked.
- All problems in a request are reported together in `fields`, not one at a time.
- Nested fields use dot paths: `clinic.address`, `days[2].periods[0].end`.
- HTML is never accepted. Text is stored and returned as plain text.
- Business rules that need data (slot open, day full, phone limit) are not validation errors. They return `409` with their own code.

## 14. Error codes and messages

| Code | HTTP | Default message | Typical page behavior |
|---|---|---|---|
| `invalid_input` | 400 | Some fields are not valid. | Show a message under each field named in `fields` |
| `invalid_date` | 400 | That date cannot be booked. | Return to today |
| `not_signed_in` | 401 | Sign in to continue. | Go to sign-in |
| `not_allowed` | 403 | You do not have access to this. | Show the not-found page |
| `doctor_unavailable` | 404 | This doctor is not taking online bookings. | Unavailable page (P-7) |
| `booking_not_found` | 404 | We could not find this booking. | Unavailable page (P-7) |
| `not_found` | 404 | Not found. | Refresh the list |
| `slot_taken` | 409 | That time was just taken. Pick another time. | Reload slots |
| `day_full` | 409 | This day is now fully booked. | Offer the next open day |
| `phone_limit_reached` | 409 | This number already has 2 bookings with this doctor on this day. | Show the message, keep the form |
| `past_cutoff` | 409 | This booking can no longer be changed. | Hide reschedule and cancel |
| `invalid_transition` | 409 | That change is not possible now. | Reload the queue |
| `closure_count_changed` | 409 | The number of bookings affected has changed. | Show the confirm dialog again with the new count |
| `file_too_large` | 413 | The photo must be 5 MB or smaller. | Show under the photo picker |
| `unsupported_file_type` | 415 | Use a JPEG, PNG or WebP image. | Show under the photo picker |
| `rate_limited` | 429 | Too many attempts. Try again in a few minutes. | Show the wait message |
| `internal_error` | 500 | Something went wrong. Try again. | Show retry |
| `service_unavailable` | 503 | The service is not available right now. Try again in a moment. | Show retry |

Rules:

- Codes are stable. A code is never reused with a new meaning.
- Patient-facing text is chosen by the page from the code, in the patient's language. The `message` field is not translated.
- `not_found`, `file_too_large` and `unsupported_file_type` are added by this document. BACKEND.md Section 11.1 should be updated to include them.

## 15. External API integrations

These are services the backend calls. They are not part of this API, and are listed so that developers know what sits behind it.

| Service | Called when | Data sent | Failure effect on this API |
|---|---|---|---|
| WhatsApp Cloud API | After a booking is created, rescheduled, or cancelled by the doctor. Before a visit, for the reminder. At sign-in, for the code. | Patient phone, and the template values: doctor name, date, time, booking link | None on the request that triggered it. The message is retried. `confirmationMessage` shows `failed` if all attempts fail. |
| Auth provider | Sign-in and session checks | Doctor's phone number | Doctor endpoints return `401` or `503`. Public booking is unaffected. |
| File storage | Photo upload | The resized image | `POST /doctor/profile/photo` returns `503` |
| Google Maps | Never called by the server | Nothing. `mapUrl` is a link opened on the patient's phone. | None |

Patient messages are sent as pre-approved templates, in the booking's `language`:

| Type | Sent when |
|---|---|
| `confirmation` | A booking is created |
| `reschedule` | A booking is moved |
| `reminder` | 60 minutes before the slot (FR-MSG-02) |
| `cancelled_by_doctor` | The doctor closes time that contains the booking |

## 16. Security considerations

| Area | Measure |
|---|---|
| Transport | HTTPS only. Plain HTTP is redirected. Strict transport security is enabled. |
| Sessions | Cookies are `HttpOnly`, `Secure`, `SameSite=Lax`. Never readable by scripts. |
| Cross-site requests | `Origin` check and JSON-only bodies on all state-changing doctor and admin endpoints |
| Cross-origin access | No CORS headers are sent. Only the product's own pages can call the API from a browser. |
| Doctor isolation | The doctor is always taken from the session. Another doctor's data returns `404`. |
| Booking tokens | 32 random characters, unguessable. Treated like a password for that one booking. Never logged. |
| Token in URLs | Booking pages send a strict referrer policy, so the token is not leaked to other sites such as the maps link |
| Doctor codes | Random, not sequential, so doctors cannot be listed by guessing |
| Listing | No endpoint lists doctors or bookings to the public |
| Personal data in responses | Public and token responses never contain a phone number. Admin responses never contain patient data. |
| Input | Every field validated on the server. Unknown fields rejected. Parameterized queries only. |
| Abuse | Rate limits (Section 12), 2 bookings per phone per doctor per day, request keys to stop duplicates |
| Uploads | Type checked by content, size capped, image re-encoded, metadata removed, generated file names |
| Hooks | Signature or secret checked before the body is read. Compared in constant time. |
| Jobs | Bearer secret required. The endpoint does nothing harmful if called repeatedly. |
| Errors | No stack traces, database messages or provider messages in responses |
| Logging | Paths logged as patterns. No names, phone numbers, codes, tokens or request bodies in logs. |
| Search engines | API responses and booking status pages are marked not to be indexed |
| Sign-in codes | Never stored, logged or returned by this API |

### 16.1 Known limits in MVP

| Limit | Why it exists | Mitigation |
|---|---|---|
| Phone numbers are not verified at booking | PRD D-2: OTP at booking is not in MVP | Per-phone limits. Messages contain no sensitive detail beyond the doctor's name and time. |
| Anyone with a booking link can cancel that booking | Patients have no accounts | Links are unguessable and sent only to the patient's own WhatsApp |
| Staff share the doctor's session | PRD A-2: no receptionist login in MVP | Planned as a separate role later |

## 17. Assumptions and open items

| ID | Item | Notes |
|---|---|---|
| AP-1 | Rate limit values in Section 12 | Review after the pilot |
| AP-2 | The queue for past dates is available for 30 days | Supports checking yesterday's visits. Reports are out of MVP. |
| AP-3 | Closures can be created up to 365 days ahead | Covers planned holidays |
| AP-4 | The status page shows the patient's name | Helps families with more than one booking. Remove `patientName` from the `Booking` object if not wanted. |
| AP-5 | Doctors see patient phone numbers in the queue | Lets staff call a patient who is late |
| AP-6 | Maximum of 5 emergency contacts and 10 personal time blocks | Keeps the booking page and schedule readable |
| Open | Walk-in entry (PRD D-5) | If approved, add `POST /doctor/walk-ins` with `name` and optional `phone`, returning the `Queue` |
| Open | OTP at booking (PRD D-2) | If approved, add a verify step before `POST /doctors/{doctorCode}/bookings` |
| Open | Auth hook request format (ARCHITECTURE.md V-1) | Confirm at setup and record it in Section 9.3 |
| Open | DATABASE.md | Must match BACKEND.md Section 3 and the field names used here |

---

*End of API.md. Any change to an endpoint must be made in this file and in BACKEND.md Section 9 in the same change.*