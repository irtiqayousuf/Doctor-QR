# ARCHITECTURE.md: Doctor QR

| | |
|---|---|
| Product | Doctor QR (working name) |
| Document | How the product is built |
| Depends on | PRD.md v0.1, DESIGN.md v0.1 |
| Version | 0.1 (draft for approval) |
| Date | 2 December 2026 |

**How to read this document**

- PRD.md decides what is built. DESIGN.md decides how it looks. This file decides how it is built. If they conflict, PRD.md wins, then DESIGN.md.
- Requirement IDs (FR-BOOK-03, NFR-07) and screen IDs (P-1, D-3) refer to PRD.md.
- **[DECISION AD-n]** needs the owner's approval. **[VERIFY V-n]** is a fact about an outside service that must be confirmed during setup, because providers change their features and plans. Both are listed in Section 20.
- No version numbers are fixed here. Use the latest stable release of each tool at project start and pin it in the lockfile.

---

## 1. Summary

Doctor QR is **one web application, one database and one messaging provider**.

| Part | Choice |
|---|---|
| Application | A single Next.js app that serves patient pages, doctor pages, admin page and the API |
| Database | One managed PostgreSQL database |
| Auth | Managed auth for doctors and admin. Patients have no account. |
| Messaging | WhatsApp Business Platform (Cloud API) |
| Background work | One scheduled job that runs every 5 minutes |
| Live updates | Polling |

There are no microservices, no message queue, no cache server, no websockets and no AI components in MVP.

### 1.1 Architecture principles

1. **One of everything.** One codebase, one deployment, one database.
2. **The server is the only thing that talks to the database.** Browsers never do.
3. **Slots and estimates are calculated, not stored.** They are derived from the schedule and the bookings each time they are needed, so they can never go out of sync.
4. **The database enforces the rules that must never break**: no double booking and no booking beyond the daily limit (NFR-07).
5. **Business rules live in plain functions** with no framework, database or network inside them, so they are easy to test.
6. **Outside services sit behind an interface**, so a provider can be replaced or faked in tests.
7. **Build for 50 doctors, leave doors open for 5,000.** Section 19 lists what changes at scale and when.

## 2. Recommended tech stack

**[DECISION AD-1]** Approve this stack.

| Layer | Choice | Reasoning |
|---|---|---|
| Language | TypeScript, strict mode | One language for frontend and backend. Types catch errors before runtime. |
| Framework | Next.js (App Router) | Pages are rendered on the server, so patient pages send very little JavaScript and load fast on weak networks (NFR-01). Frontend and API live in one project. |
| Styling | Tailwind CSS with DESIGN.md tokens as the theme | Enforces the design tokens. Logical properties give right-to-left layout without separate styles. |
| Accessible primitives | Radix UI, only for dialog and bottom sheet | Focus trapping and keyboard behavior are hard to get right by hand (DESIGN.md Section 12). |
| Icons | Lucide | One outline set, loaded icon by icon. |
| Translation | next-intl with one message file per language | Handles plurals ("8 open") and right-to-left direction. |
| Validation | Zod | The same rules validate input in the browser and on the server. |
| Database | PostgreSQL on Supabase, Mumbai region | Relational data with transactions and constraints, which this product depends on. Managed backups. Data stays in India. |
| Database access | Drizzle ORM | Typed queries, plain SQL migrations kept in the repository, and full transaction support. |
| Authentication | Supabase Auth | Handles one-time codes, sessions and rate limits, so no custom auth code is written. |
| File storage | Supabase Storage | Doctor photos only. |
| Hosting | Vercel, functions in the Mumbai region | Zero server maintenance, a preview site for every change, instant rollback. |
| Messaging | WhatsApp Cloud API, direct from Meta | The channel required by the PRD. Going direct avoids a reseller's markup and extra dashboard. |
| Scheduler | Supabase Cron calling one protected endpoint | Sends reminders and retries failed messages. No extra service. |
| QR codes | The `qrcode` library, on the server | Generated in the product, as the PRD requires. |
| Error monitoring | Sentry | Meets NFR-14 without building a log viewer. |
| Unit and integration tests | Vitest | Fast, works with TypeScript without setup. |
| End-to-end tests | Playwright | Tests real browsers at phone sizes, including right-to-left. |
| CI | GitHub Actions | Runs checks on every change. |

### 2.1 What was considered and rejected

| Option | Why not |
|---|---|
| Separate frontend and backend apps | Two deployments and two codebases for a product this size add work with no benefit. |
| Native mobile apps | The PRD requires no app download. |
| Websockets or a realtime service for live updates | Polling every 20 seconds meets the 30-second requirement (FR-TURN-04) and is simpler and more reliable on weak mobile networks. |
| Redis for rate limiting and caching | PostgreSQL handles MVP volume. See Section 19. |
| A message queue | An outbox table and one scheduled job give the same reliability at this scale. |
| NoSQL database | Bookings need transactions and uniqueness constraints. |
| Storing every slot as a row | Derived slots cannot go stale when the doctor changes a schedule. |
| A WhatsApp reseller (BSP) | Extra cost and another vendor. Revisit if Meta's direct setup proves difficult (PRD D-4). |

## 3. System overview

```mermaid
flowchart LR
    subgraph Browsers
        P["Patient phone browser<br/>no login"]
        D["Doctor browser<br/>signed in"]
        A["Admin browser<br/>signed in"]
    end

    subgraph App["Next.js app on Vercel, Mumbai"]
        UI["Pages<br/>server rendered"]
        API["API routes<br/>/api/v1"]
        SVC["Services<br/>use cases"]
        DOM["Domain<br/>pure rules"]
        ADP["Adapters<br/>database, messaging, storage"]
    end

    subgraph Supabase["Supabase, Mumbai"]
        DB[("PostgreSQL")]
        AUTH["Auth"]
        STO["Storage"]
        CRON["Cron"]
    end

    WA["WhatsApp Cloud API"]
    MAPS["Google Maps<br/>link only"]
    SEN["Sentry"]

    P --> UI
    D --> UI
    A --> UI
    P --> API
    D --> API
    A --> API
    UI --> SVC
    API --> SVC
    SVC --> DOM
    SVC --> ADP
    ADP --> DB
    ADP --> STO
    ADP --> WA
    UI --> AUTH
    CRON --> API
    WA -->|delivery status| API
    AUTH -->|send code| API
    P -.->|opens| MAPS
    App --> SEN
```

## 4. Frontend architecture

### 4.1 Rendering

| Screen group | Rendering | Reason |
|---|---|---|
| Patient pages (P-1 to P-8) | Rendered on the server for each request. Small interactive parts (slot picker, form, ticket polling) run in the browser. | Fast first load and always-fresh slots. |
| Doctor pages (D-1 to D-8) | Rendered on the server, with interactive parts in the browser. | Same code patterns as patient pages. |
| Privacy and Terms | Static content from Markdown files, one per language. | Rarely changes, loads instantly. |

### 4.2 Rules

- **Server first.** A component runs in the browser only if it needs interaction or polling.
- **No global state library.** Server data comes from the server on each page load. Browser state is local to a component.
- **No client-side data cache library in MVP.** Polling uses a small shared hook.
- **Components follow DESIGN.md Section 5** one to one. A component not defined there is not built.
- **Design tokens** from DESIGN.md are defined once in the Tailwind theme. Raw color and spacing values in components are not allowed and are blocked by lint rules.
- **Performance budget for patient pages**: under 100 KB of JavaScript (compressed) on first load. CI fails if the budget is exceeded.

### 4.3 URL structure

| URL | Screen | Access |
|---|---|---|
| `/d/{doctorCode}` | P-1 Booking page | Public |
| `/d/{doctorCode}/confirm` | P-2 Confirm details | Public |
| `/b/{bookingToken}` | P-3 Booking status | Anyone with the link |
| `/b/{bookingToken}/reschedule` | P-4 Reschedule | Anyone with the link |
| `/privacy`, `/terms` | P-6, P-8 | Public |
| `/doctor/sign-in` | D-1 | Public |
| `/doctor/setup` | D-2 | Doctor |
| `/doctor/today` | D-3 | Doctor |
| `/doctor/schedule` | D-4 | Doctor |
| `/doctor/time-off` | D-5 | Doctor |
| `/doctor/profile` | D-6, D-8 | Doctor |
| `/doctor/qr` | D-7 | Doctor |
| `/admin/doctors` | A-1 | Admin |

- `doctorCode` is a short random code, not the doctor's name. It is created once and never changes, so printed QR codes stay valid (FR-PROF-04).
- `bookingToken` is a long random value that cannot be guessed (FR-TRUST-03).
- **Language is not part of the URL.** It is stored in a cookie, so one QR works for every language. The first visit uses the phone's language.

### 4.4 Live updates

| Screen | Interval | Rules |
|---|---|---|
| P-3 Booking status | Every 20 seconds | Pauses when the tab is hidden. Refreshes at once when the tab becomes visible. Stops when the booking reaches a final state. |
| D-3 Today's queue | Every 10 seconds | Same pause rules. Refreshes at once after any action by the doctor. |
| P-1 Slot list | No polling | Refreshes when the day changes, when the page regains focus, and when a slot is found taken. |

If a poll fails, the screen shows the reconnecting state from DESIGN.md and retries with increasing delays.

## 5. Backend architecture

The backend has four layers. Each layer may only call the layer below it.

| Layer | Responsibility | May not |
|---|---|---|
| **Routes** (API routes and pages) | Read the request, check who is calling, validate input, call one service, shape the response | Contain business rules or database queries |
| **Services** (use cases) | One function per user action: create booking, mark visit, close day. Open transactions, call domain rules, call adapters. | Know about HTTP |
| **Domain** (pure rules) | Slot generation, capacity, reserved slot placement and release, turn time estimate, status transitions | Touch the database, network, clock or framework. The current time is passed in. |
| **Adapters** | Database queries, WhatsApp client, storage, QR generation | Contain business rules |

### 5.1 Domain modules

| Module | Rules it owns | PRD reference |
|---|---|---|
| `slots` | Generate a day's slots from working periods, slot length, personal time and closures | FR-MODEL-01, FR-DAY-04, FR-DAY-08 |
| `capacity` | Bookable capacity, effect of the daily limit and quick adjust | FR-MODEL-02, FR-DAY-05, FR-DAY-06 |
| `emergency` | Place reserved slots evenly, decide when each is released | FR-EMG-02, FR-EMG-03 |
| `estimate` | Turn time and range for every waiting patient | FR-TURN-02, FR-TURN-03 |
| `queue` | Queue order, the "next" patient, allowed status changes | FR-QUEUE-01 to FR-QUEUE-04 |
| `booking-rules` | Booking window, per-phone limit, change cutoff | FR-BOOK-03, FR-BOOK-10, FR-BOOK-12 |

Every number marked as an assumption in the PRD (booking window, range width, release time, reminder time) is a named constant in one configuration file, so approving a different value is a one-line change.

### 5.2 Day state

One service function, `getDayState(doctor, date, now)`, loads the schedule, overrides, bookings and emergency entries for a doctor's day and returns everything derived from them: slots, open slots, capacity, queue order and estimates.

Every screen that shows slots, the queue or an estimate uses this one function. There is exactly one implementation of each rule.

## 6. Data flow

### 6.1 Patient books a visit

```mermaid
sequenceDiagram
    participant B as Patient browser
    participant R as API route
    participant S as Booking service
    participant DB as PostgreSQL
    participant W as WhatsApp

    B->>R: POST booking (doctor, date, slot, name, phone, request key)
    R->>R: Rate limit and validate
    R->>S: createBooking
    S->>DB: Begin transaction
    S->>DB: Lock this doctor's day
    S->>DB: Load schedule, overrides, bookings
    S->>S: Domain checks (slot open, capacity, phone limit)
    S->>DB: Insert booking, consent record, outbox message
    S->>DB: Commit
    S-->>R: Booking with token
    R-->>B: 201 with booking link
    B->>B: Go to booking status page
    R->>W: Send confirmation (after responding)
    W-->>R: Accepted or failed
    R->>DB: Update outbox and message log
```

- The **request key** is created by the browser once per booking attempt. If the connection drops and the browser retries, the server returns the booking it already made (NFR-03).
- The confirmation is sent after the response, so a slow WhatsApp call never delays the patient.

### 6.2 Patient watches the turn time

```mermaid
sequenceDiagram
    participant B as Patient browser
    participant R as API route
    participant S as Day state service
    participant DB as PostgreSQL

    loop Every 20 seconds while the tab is visible
        B->>R: GET booking status (token)
        R->>S: getDayState for that doctor and date
        S->>DB: Read schedule, bookings, emergencies
        S->>S: Domain: compute estimate for this booking
        R-->>B: Status, estimate range, updated time
        B->>B: Update ticket if changed
    end
```

### 6.3 Doctor marks a visit

```mermaid
sequenceDiagram
    participant B as Doctor browser
    participant R as API route
    participant S as Queue service
    participant DB as PostgreSQL

    B->>R: POST mark visit (booking, action)
    R->>R: Check session and role
    R->>S: markVisit(doctor from session, booking, action)
    S->>DB: Check booking belongs to this doctor
    S->>S: Domain: is this status change allowed
    S->>DB: Update status, insert queue event
    R-->>B: Updated queue
    Note over B: Patients see new estimates on their next poll
```

### 6.4 Reminders and retries

```mermaid
sequenceDiagram
    participant C as Supabase Cron
    participant R as Job endpoint
    participant S as Messaging service
    participant DB as PostgreSQL
    participant W as WhatsApp

    C->>R: POST run jobs (with secret), every 5 minutes
    R->>S: runDueMessages
    S->>DB: Create reminder messages for bookings 60 minutes away
    S->>DB: Claim pending and failed outbox messages
    loop Each message
        S->>W: Send template message
        W-->>S: Accepted or failed
        S->>DB: Mark sent, or schedule a retry
    end
```

### 6.5 Doctor closes a day with bookings

1. Doctor picks the date. The service returns the number of bookings affected.
2. Doctor confirms in the dialog (FR-DAY-09).
3. In one transaction: the closure is saved, affected bookings become "Cancelled by doctor", and one outbox message is created for each.
4. Messages are sent after the transaction commits.

## 7. Flow of steps: booking

```mermaid
flowchart TD
    A["Patient scans QR"] --> B{"Doctor code valid<br/>and approved?"}
    B -- No --> B1["Unavailable page"]
    B -- Yes --> C["Show booking page"]
    C --> D{"Open slots today?"}
    D -- No --> D1["Fully booked or closed<br/>offer next day"]
    D1 --> E
    D -- Yes --> E["Patient picks a slot"]
    E --> F["Patient enters name and phone"]
    F --> G{"Input valid?"}
    G -- No --> F
    G -- Yes --> H{"Rate limit ok?"}
    H -- No --> H1["Ask to wait"]
    H -- Yes --> I["Lock the doctor's day"]
    I --> J{"Slot still open?"}
    J -- No --> J1["Message: time just taken<br/>back to slot list"]
    J1 --> E
    J -- Yes --> K{"Under daily limit?"}
    K -- No --> D1
    K -- Yes --> L{"Phone under<br/>booking limit?"}
    L -- No --> L1["Message: limit reached"]
    L -- Yes --> M["Save booking, consent<br/>and outbox message"]
    M --> N["Show booking status page<br/>with turn ticket"]
    M --> O["Send WhatsApp confirmation"]
    O --> P{"Sent?"}
    P -- Yes --> Q["Log delivered"]
    P -- No --> R["Log failure, retry later<br/>page asks patient to save link"]
```

## 8. Folder structure

```text
doctor-qr/
  docs/                      PRD.md, DESIGN.md, ARCHITECTURE.md and the other project documents
  AGENTS.md
  README.md
  .env.example               Every variable with a description and no real values
  drizzle/                   SQL migrations, generated and committed
  messages/                  en.json, hi.json, ur.json
  content/                   privacy and terms in Markdown, one file per language
  public/                    Static files
  src/
    app/                     Routes only. Thin files.
      (patient)/
        d/[doctorCode]/      P-1, P-2
        b/[bookingToken]/    P-3, P-4
        privacy/  terms/     P-6, P-8
      doctor/                D-1 to D-8
      admin/                 A-1
      api/
        v1/                  Public and doctor API
        hooks/               WhatsApp webhook, auth code delivery
        jobs/                Scheduled job endpoint
      not-found.tsx          404 page
      error.tsx              Error page
    components/
      ui/                    DESIGN.md components: button, row, sheet, ticket
      patient/               Screen-specific compositions
      doctor/
    domain/                  Pure rules. No imports from outside this folder except types.
      slots.ts  capacity.ts  emergency.ts  estimate.ts  queue.ts  booking-rules.ts
      config.ts              Named constants for PRD assumptions
    services/                Use cases
      booking.ts  day-state.ts  queue.ts  schedule.ts  profile.ts  messaging.ts  admin.ts
    db/
      schema.ts              Table definitions
      client.ts              Connection
      queries/               All SQL lives here, grouped by table
    integrations/
      whatsapp/              Client, templates, webhook verification, fake for tests
      storage.ts
      qr.ts
    auth/                    Session helpers and role checks
    lib/                     Errors, rate limit, time helpers, logging, env validation
    i18n/                    Language detection and setup
    middleware.ts            Protects /doctor and /admin
  tests/
    unit/                    Domain tests
    integration/             Services against a real test database
    e2e/                     Playwright journeys
```

### 8.1 Dependency rules

These are enforced by lint rules, not by convention.

| Folder | May import from |
|---|---|
| `domain` | Nothing outside `domain` |
| `services` | `domain`, `db`, `integrations`, `lib` |
| `app` and `components` | `services` (server only), `components`, `lib`, `i18n`, `auth` |
| `db`, `integrations` | `lib` |

No file under `components` or any browser-side code may import from `db` or `integrations`.

## 9. Database interaction

The full schema belongs in DATABASE.md. This section fixes the rules that schema must follow.

### 9.1 Access rules

- Only server code connects to the database, through Drizzle.
- All queries live in `src/db/queries`. Services call query functions. No SQL anywhere else.
- Serverless functions connect through the provider's connection pooler. Migrations use a direct connection.
- Row Level Security is switched on for every table with no permissive policies. The app connects with a server-side role. This means that if a browser-facing key ever leaks, it can read nothing.

### 9.2 Guarantees enforced by the database

| Guarantee | Mechanism |
|---|---|
| No double booking of a slot (FR-MODEL-03) | A unique index on doctor, date and slot time, covering active bookings only |
| Daily limit never exceeded (NFR-07) | Every booking transaction first locks one row representing that doctor's day, so bookings for the same day are processed one at a time, then counts and checks capacity |
| No duplicate booking on retry (NFR-03) | A unique index on the request key |
| A booking always belongs to one doctor | Foreign keys, not nullable |
| Valid statuses only | A fixed list of allowed values |

The application checks these rules first to give a friendly message. The database constraints are the backstop that makes them impossible to break.

### 9.3 Data conventions

| Topic | Rule |
|---|---|
| Time zone | Moments in time are stored in UTC. A booking's date and slot time are stored as a local date and local time in IST, because a clinic day is a local concept. One helper module does all conversions. |
| Identifiers | Random UUIDs for internal keys. Separate random codes for `doctorCode` and `bookingToken`. |
| Phone numbers | Stored in one normalized international format |
| Derived data | Slots, capacity, queue position and estimates are never stored |
| History | Status changes are added to a queue events table and never overwritten (FR-QUEUE-07) |
| Deleting | Bookings are never deleted by the app. Cancellation is a status. |
| Migrations | Generated as SQL files, reviewed, committed, and applied by the deployment pipeline. Never edited by hand in production. |
| Schema changes | Always backward compatible with the currently deployed code: add first, deploy, then remove later |

### 9.4 Message outbox

When a service needs to send a message, it inserts a row into an outbox table **inside the same transaction** as the booking change. The message is then sent after commit, and the scheduled job retries anything that failed. A booking and its message can therefore never be out of step (FR-MSG-05).

## 10. Authentication and authorization

Full detail belongs in the authentication and security document. This section fixes the model.

### 10.1 Who is who

| Actor | How identified | Credential |
|---|---|---|
| Patient | Not identified | The `bookingToken` in the link gives access to that one booking only |
| Doctor | Supabase Auth user | Phone number and a one-time code |
| Admin | Supabase Auth user with the admin role | Same sign-in, plus a role stored in the database |
| Scheduled job | Shared secret in a header | `CRON_SECRET` |
| WhatsApp webhook | Signature on each request | Verified with the app secret |

### 10.2 Doctor sign-in

**[DECISION AD-2]** Doctors sign in with a phone number and a one-time code delivered over WhatsApp, using the same WhatsApp account as patient messages.

- Supabase Auth creates, checks and rate-limits the code and manages the session.
- A delivery hook hands the code to this app, which sends it as a WhatsApp authentication message. **[VERIFY V-1]**
- Fallback if this cannot be set up: sign-in by email with a one-time code. This needs no extra vendor.
- Sessions are kept in secure, HTTP-only cookies and refreshed automatically.
- SMS is not used. It would require telecom sender registration, which is outside MVP (PRD: SMS is "Next").

### 10.3 Authorization rules

1. Middleware blocks `/doctor/*` and `/admin/*` without a valid session.
2. Every API route and every service checks the role again. Middleware alone is never trusted.
3. **The doctor's identity always comes from the session, never from the request.** A request cannot name which doctor it acts for.
4. Every query for doctor data is filtered by that doctor's ID inside the query function (FR-TRUST-04).
5. A booking token gives read access to one booking and the right to reschedule or cancel it, nothing else.
6. Public pages return only the public fields of a doctor. Patient names and phone numbers are never returned by any public endpoint.
7. Roles in MVP: `doctor` and `admin`. The role is stored in the app's own table so that `receptionist` can be added later without changing the model.

## 11. API architecture

Endpoint-by-endpoint detail belongs in API.md. This section fixes the style.

### 11.1 Style

- REST over HTTPS, JSON in and out, under `/api/v1`.
- Pages read data by calling services directly on the server. The API is for actions from the browser and for polling.
- Every request body and query is validated with a Zod schema. The same schema is used by the form in the browser.
- All times in responses are ISO 8601 with an offset.

### 11.2 Groups

| Group | Path prefix | Caller | Auth |
|---|---|---|---|
| Public booking | `/api/v1/doctors/{doctorCode}/...` | Patient browser | None, rate limited |
| Booking by token | `/api/v1/bookings/{bookingToken}/...` | Patient browser | Token |
| Doctor | `/api/v1/doctor/...` | Doctor browser | Session, doctor role |
| Admin | `/api/v1/admin/...` | Admin browser | Session, admin role |
| Hooks | `/api/hooks/...` | WhatsApp, Supabase Auth | Signature or secret |
| Jobs | `/api/jobs/...` | Supabase Cron | Secret |

### 11.3 Conventions

| Topic | Rule |
|---|---|
| Success | `200` for reads and updates, `201` for a created booking |
| Errors | One shape for every error: a stable `code`, a `message`, and optional `fields` for form errors |
| Error text | The API returns codes. The browser shows the translated text for that code. |
| Idempotency | Creating a booking requires a request key. Repeats return the original result. |
| Rate limits | Applied per phone number and per network address on public endpoints. Returns `429` with a wait time. |
| Caching | API responses are never cached by browsers or the network |
| Versioning | `/v1` stays stable. Breaking changes need `/v2`. |

### 11.4 Rate limiting

Counters are kept in a PostgreSQL table with a time window. This is enough for MVP volume and adds no new service (FR-BOOK-11).

## 12. External services

| Service | Used for | How it is called | If it fails |
|---|---|---|---|
| Supabase PostgreSQL | All data | Drizzle through the connection pooler | The app shows the error page. Nothing can be booked. |
| Supabase Auth | Doctor and admin sign-in | Server-side SDK with cookies | Doctors cannot sign in. Patient booking still works. |
| Supabase Storage | Doctor photos | Server-side upload after resizing | Profile shows initials instead |
| Supabase Cron | Triggering the job endpoint | HTTP call every 5 minutes | Reminders are late. The next run catches up. |
| WhatsApp Cloud API | Confirmation, reschedule, reminder, cancellation, sign-in code | HTTPS from the messaging adapter | The booking still stands. Message is retried. The page tells the patient to save the link. |
| Google Maps | Directions | A plain link opened on the patient's phone. No API call, no key. | Not applicable |
| Sentry | Error reports | SDK | Errors still appear in hosting logs |
| Vercel | Hosting | Not applicable | Site is down |

### 12.1 WhatsApp integration rules

- All sending goes through one `MessagingProvider` interface with one method per message type. The WhatsApp client is one implementation. A fake implementation is used in tests and local development.
- Messages are pre-approved templates, one per message type per language: 4 patient types in 3 languages, plus 1 sign-in template. **[VERIFY V-2]**
- A webhook receives delivery results and updates the message log. Every webhook request has its signature checked before it is read.
- Template names and languages are defined in one file.
- A setting, `MESSAGING_MODE`, switches between really sending and only logging. Staging and local never message real patients by accident.
- Adding SMS later means adding a second implementation of the same interface. Nothing else changes.

## 13. AI architecture

**No AI is used in the product in MVP.** Nothing in PRD.md requires it.

- Slot generation, estimates and queue order are fixed rules, and must be predictable and testable.
- No patient data is sent to any AI service.
- AGENTS.md is about how coding agents work on this repository. It is not a product feature.

If an AI feature is proposed later, it needs its own PRD entry, and a review of what patient data it would touch, before any design work.

## 14. Environment configuration

### 14.1 Environments

| Environment | Purpose | Database | Messaging |
|---|---|---|---|
| Local | Development | Local database from the Supabase CLI | Log only |
| Preview | One per pull request | Shared staging database | Log only |
| Staging | Final check before release | Staging database | Real sending to an allowlist of test numbers |
| Production | Real clinics | Production database | Real sending |

Staging and production are separate Supabase projects with separate keys. Production data is never copied to other environments.

### 14.2 Variables

| Variable | Used by | Secret |
|---|---|---|
| `APP_URL` | Building links in messages and QR codes | No |
| `DATABASE_URL` | App, pooled connection | Yes |
| `DATABASE_URL_DIRECT` | Migrations only | Yes |
| `SUPABASE_URL` | Auth and storage | No |
| `SUPABASE_PUBLIC_KEY` | Auth in the browser | No |
| `SUPABASE_SECRET_KEY` | Server-side storage and admin tasks | Yes |
| `AUTH_HOOK_SECRET` | Verifying the sign-in code hook | Yes |
| `WHATSAPP_ACCESS_TOKEN` | Sending messages | Yes |
| `WHATSAPP_PHONE_NUMBER_ID` | Sending messages | No |
| `WHATSAPP_APP_SECRET` | Verifying webhooks | Yes |
| `WHATSAPP_WEBHOOK_VERIFY_TOKEN` | Webhook setup | Yes |
| `MESSAGING_MODE` | `live`, `allowlist` or `log` | No |
| `MESSAGING_ALLOWLIST` | Test numbers for staging | No |
| `CRON_SECRET` | Protecting the job endpoint | Yes |
| `SENTRY_DSN` | Error reporting | No |

Exact names for provider keys follow the provider's current naming.

### 14.3 Rules

- All variables are validated when the app starts. A missing or malformed variable stops the app with a clear message.
- Secrets live only in the hosting provider's settings and in local `.env` files that are never committed.
- `.env.example` lists every variable with a description and no real values.
- Only variables explicitly marked public are available to browser code. Secrets are imported only from one server-only module.
- Product settings that the owner may change (booking window, range width, reminder time) live in `domain/config.ts`, not in environment variables.

## 15. Error handling

### 15.1 Error types

| Type | Meaning | HTTP | Example codes |
|---|---|---|---|
| Validation | Input is wrong | 400 | `invalid_phone`, `invalid_time` |
| Not signed in | No valid session | 401 | `not_signed_in` |
| Not allowed | Signed in, wrong role or wrong owner | 403 | `not_allowed` |
| Not found | Unknown doctor code or booking token | 404 | `doctor_unavailable`, `booking_not_found` |
| Conflict | A business rule blocked the action | 409 | `slot_taken`, `day_full`, `phone_limit_reached`, `past_cutoff` |
| Too many requests | Rate limit | 429 | `rate_limited` |
| Internal | Anything unexpected | 500 | `internal_error` |
| Service down | Database or provider unavailable | 503 | `service_unavailable` |

### 15.2 Rules

- Services throw typed errors with a code. One wrapper around all API routes turns them into the standard response. Routes do not build error responses by hand.
- Expected errors (validation, conflict) are normal results and are not reported to Sentry. Unexpected errors always are.
- Internal details, stack traces and database messages are never sent to the browser.
- Each code maps to one translated message and one behavior in the UI, as defined in PRD Section 14 and DESIGN.md Section 8.
- A failed doctor action returns the row to its previous state and offers a retry (PRD Section 14).
- A failed WhatsApp send never fails the booking. It is logged, retried up to a fixed number of times with increasing delays, and then marked failed and shown on A-1.
- Logs contain a request ID, the error code and internal IDs. **Logs never contain patient names, phone numbers, one-time codes or booking tokens.**
- A database error inside a transaction rolls back everything in it.
- Framework error pages (`not-found`, `error`) render the designs in DESIGN.md Section 14.

## 16. Security boundaries

```mermaid
flowchart TB
    subgraph Z1["Zone 1: Untrusted"]
        PB["Patient browser"]
        NET["Anyone on the internet"]
    end
    subgraph Z2["Zone 2: Authenticated"]
        DBR["Doctor browser"]
        ABR["Admin browser"]
    end
    subgraph Z3["Zone 3: Trusted server"]
        APP["Next.js server code<br/>holds all secrets"]
    end
    subgraph Z4["Zone 4: Private data"]
        PG[("PostgreSQL")]
        ST["Storage"]
    end
    subgraph Z5["Zone 5: Third parties"]
        WAP["WhatsApp"]
        SN["Sentry"]
    end

    PB -->|validated, rate limited| APP
    NET -->|validated, rate limited| APP
    DBR -->|session and role checked| APP
    ABR -->|session and admin role checked| APP
    APP -->|only path to data| PG
    APP --> ST
    APP -->|name, phone, booking details only| WAP
    APP -->|no personal data| SN
    WAP -->|signature verified| APP
```

| Boundary | Rule |
|---|---|
| Browser to server | Every input is treated as hostile and validated on the server, even if the browser already validated it |
| Zone 1 to data | Public endpoints return only public doctor fields and the caller's own booking |
| Zone 2 to data | A doctor can reach only rows with their own doctor ID. An admin can reach doctor profiles and the message log, not patient lists. |
| Server to database | The database accepts connections only with server-held credentials. Row Level Security denies everything else. |
| Secrets | Exist only in Zone 3. No secret is ever sent to a browser or written to a log. |
| Server to WhatsApp | Sends only what the message needs |
| Server to Sentry | Personal data is removed before sending |
| Inbound hooks and jobs | Rejected unless the signature or secret is valid |
| Uploads | Photos only, with type and size checked on the server, resized, and stored under a generated name |
| Transport | HTTPS only, with strict transport security |
| Browser protections | Content security policy, no framing by other sites, secure HTTP-only same-site cookies |
| Dependencies | Lockfile committed. Automated alerts for known vulnerabilities. New dependencies need a stated reason. |

## 17. Testing approach

| Level | Tool | What it covers | Priority |
|---|---|---|---|
| Unit | Vitest | Every domain module, with table-style cases: slot generation, capacity, reserved slot placement and release, estimates, status changes. Includes edge cases: breaks, two working periods, limit lowered below bookings, day boundaries. | Highest. These rules are the product. |
| Integration | Vitest with a real local PostgreSQL | Services end to end: booking, reschedule, cancel, close day, mark visit. Includes **concurrency tests** that fire many bookings at one slot and at the last place under the limit, and assert exactly one succeeds. | High |
| API | Vitest | Each route: validation, auth, role and ownership checks, error shape. Includes tests that one doctor cannot read another's data. | High |
| End to end | Playwright at phone size | J1 book, J3 reschedule and cancel, J5 run the queue, J7 add emergency, and doctor onboarding. Run in English and in Urdu to cover right-to-left. | Medium, few but reliable |
| Accessibility | Automated checks inside Playwright | Every screen passes automated checks. Manual screen reader pass before launch. | Medium |
| Performance | Bundle size check in CI | Patient page budget from Section 4.2 | Medium |

Rules:

- The current time is always passed into domain functions, so tests can set any time.
- WhatsApp is always the fake provider in tests. No test sends a real message.
- Every bug fix comes with a test that fails without the fix.
- Tests refer to requirement IDs in their names where one applies.

## 18. Deployment approach

### 18.1 Pipeline

```mermaid
flowchart LR
    A["Pull request"] --> B["CI: lint, types,<br/>unit, integration,<br/>bundle size"]
    B --> C["Preview site"]
    C --> D["End-to-end tests<br/>on preview"]
    D --> E["Review and merge<br/>to main"]
    E --> F["Apply migrations<br/>to staging"]
    F --> G["Deploy to staging"]
    G --> H["Smoke tests"]
    H --> I{"Owner approves<br/>release?"}
    I -- Yes --> J["Apply migrations<br/>to production"]
    J --> K["Deploy to production"]
    K --> L["Smoke tests<br/>and monitoring"]
```

### 18.2 Rules

- `main` is always releasable. All changes arrive by pull request with passing checks.
- Production release is a manual approval step. **[DECISION AD-3]**
- Migrations run before the new code is deployed and must work with both the old and the new code.
- Rollback of code is the hosting provider's instant rollback to the previous deployment. Because migrations are backward compatible, the previous code still works.
- Releases to production happen outside clinic hours where possible (NFR-06).
- Daily database backups are enabled, and a restore is rehearsed once before launch (NFR-13). **[VERIFY V-3]**
- Monitoring at launch: Sentry alerts for new errors, an uptime check on the booking page, and a daily look at failed messages on A-1.

## 19. MVP now, scalability later

| Area | MVP | Change when | Future approach |
|---|---|---|---|
| Live updates | Polling every 10 to 20 seconds | Polling load becomes a meaningful share of traffic | Short-lived cache of day state per doctor, then a realtime channel |
| Day state | Calculated on every request | Response times for status polls rise | Cache per doctor and date for a few seconds, cleared on any change |
| Rate limiting | PostgreSQL counters | Public traffic grows or abuse appears | A dedicated in-memory store |
| Messaging | Outbox table and a 5-minute job | Message volume exceeds what one job run can send | A managed queue with workers. The outbox table stays. |
| Channels | WhatsApp only | PRD "Next": SMS fallback | Second implementation of `MessagingProvider` |
| Roles | Doctor and admin | PRD "Next": receptionist login | New role value and permission checks in services |
| Clinics | One doctor, one clinic | PRD "Next": multiple doctors | Clinic is already a separate table. Add clinic-level pages and membership. |
| Walk-ins | Emergency entry only | PRD D-5 is approved | Bookings already carry a `source` field. Add the entry form and the service function. |
| Phone check | Limits only | PRD D-2 is approved | One-time code step before confirm, reusing the WhatsApp provider |
| Reports | Queue events are recorded | PRD "Later": reports | Read from queue events. No new data capture needed. |
| Payments | None | PRD "Later" | New integration behind its own interface |
| Database | One instance | Sustained high load | Larger instance, then a read replica for status polls |
| Regions | Mumbai only | Expansion outside India | Review data residency first |

What is deliberately done now because it is cheap now and expensive later:

- Clinic as its own table.
- A `source` field on bookings.
- Roles in the app's own table.
- Messaging and storage behind interfaces.
- Queue events recorded from day one.
- Text and layout ready for more languages.

## 20. Decisions, checks and assumptions

### 20.1 Decisions requiring approval

| ID | Decision | Recommendation |
|---|---|---|
| AD-1 | The tech stack in Section 2 | Approve |
| AD-2 | Doctor sign-in by phone and a one-time code over WhatsApp, with email code as fallback | Approve. This settles PRD D-3. |
| AD-3 | Production releases need the owner's manual approval | Approve for the pilot |
| AD-4 | WhatsApp direct from Meta, not through a reseller | Approve. This settles PRD D-4 unless setup fails. |
| AD-5 | Paid plans for hosting and database | Budget for them. Free tiers typically restrict commercial use, backups or uptime. See V-3 and V-4. |
| AD-6 | Sentry for error monitoring | Approve |
| AD-7 | All data hosted in the Mumbai region | Approve, subject to the legal review in PRD D-9 |

### 20.2 Facts to verify during setup

| ID | Check | If it does not hold |
|---|---|---|
| V-1 | Supabase Auth can hand one-time codes to a custom delivery hook, and WhatsApp allows authentication templates for the business account | Use email one-time codes for doctors |
| V-2 | Current WhatsApp template approval steps, per-message charges for each message category in India, and business verification requirements | Adjust budget and timeline. Consider a reseller. |
| V-3 | The chosen database plan includes daily backups, does not pause when idle, and offers the Mumbai region | Choose a plan that does |
| V-4 | The chosen hosting plan permits commercial use and runs functions in Mumbai | Choose a plan that does |
| V-5 | Supabase Cron can call an external HTTPS endpoint every 5 minutes | Use the hosting provider's scheduler |

### 20.3 Assumptions

| ID | Assumption |
|---|---|
| AA-1 | One developer or one coding agent works on the codebase at a time, so a single repository and simple branching are enough |
| AA-2 | Peak load in MVP is low: at most a few requests per second |
| AA-3 | The owner will complete Meta business verification, which needs business documents |
| AA-4 | A custom domain will be bought before QR codes are printed, because the domain is inside every QR and must never change |

---

*End of ARCHITECTURE.md. DATABASE.md, API.md and the security document must follow the rules set here. If a later document needs to break a rule, update this file first.*