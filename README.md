# Doctor QR

A QR-based booking system for independent doctors and small clinics. A patient scans the doctor's QR code, books a time in three taps, and sees an honest estimate of when their turn will come. The doctor sets a daily limit, protects personal time, and keeps a separate lane for emergencies.

No app download is needed by patients or doctors.

> **Project status**: planning and documentation are complete. Code has not been written yet. Development starts with [PLAN.md](docs/PLAN.md) Phase 1. "Doctor QR" is a working name.

---

## Contents

- [Why this exists](#why-this-exists)
- [Key features](#key-features)
- [Tech stack](#tech-stack)
- [Folder structure](#folder-structure)
- [Getting started](#getting-started)
- [Running the project](#running-the-project)
- [Configuration](#configuration)
- [Database](#database)
- [API summary](#api-summary)
- [AI agents](#ai-agents)
- [How the product is used](#how-the-product-is-used)
- [Testing](#testing)
- [Contributing](#contributing)
- [Roadmap](#roadmap)
- [Documentation index](#documentation-index)
- [License](#license)

---

## Why this exists

**For patients**, a token number says nothing about when the turn will come. They arrive too early and wait for hours, or arrive late and miss it.

**For doctors**, there is no cap on the day. Patients keep arriving, lunch and family time disappear, and emergencies break the queue with nobody told why.

Doctor QR makes one promise to each side:

| For | Promise |
|---|---|
| Patient | Book from a QR scan with only a name and phone number. See an estimated turn time that updates as the queue moves. |
| Doctor | Set a daily limit and personal time that patients cannot book into. Handle emergencies without breaking the queue. |

The first market is India, with patient screens in English, Hindi and Urdu.

## Key features

### Patient (no account, no app)

- Scan the doctor's QR and land on a mobile web page
- See open times for today and the next 6 days
- Book with name and phone number only
- See an estimated turn time as a range, such as "11:30 to 11:50", updated live
- Get a WhatsApp confirmation and one reminder
- Get directions and plain-language clinic details
- Reschedule or cancel in one tap

### Doctor

- A daily booking limit, with a different limit for each weekday
- Personal time blocks for lunch, prayer and family time
- "Take fewer patients today" in one tap
- Reserved emergency slots and a separate emergency queue
- Today's queue: see who is next, mark done, late or no-show, with undo
- Close a day or hours, with affected patients told automatically
- A printable QR code that never changes

### Platform

- Manual approval of each doctor before their page goes public
- Minimal data: name and phone number only, no medical details
- Works on low-cost Android phones and slow connections

The full list, with what is in and out of the first release, is in [PRD.md](docs/PRD.md) Section 15.

## Tech stack

| Layer | Choice |
|---|---|
| Language | TypeScript (strict) |
| Framework | Next.js with the App Router: pages and API in one app |
| Styling | Tailwind CSS with the project's design tokens |
| Translation | next-intl (English, Hindi, Urdu, with right-to-left support) |
| Validation | Zod |
| Database | PostgreSQL on Supabase, Mumbai region |
| Database access | Drizzle ORM |
| Sign-in | Supabase Auth: phone number and one-time code |
| File storage | Supabase Storage |
| Messaging | WhatsApp Business Platform (Cloud API) |
| Hosting | Vercel, Mumbai region |
| Error monitoring | Sentry |
| Tests | Vitest and Playwright |
| CI | GitHub Actions |

Design in one line: **one web app, one database, one messaging provider.** There are no microservices, no message queue, no cache server and no AI in the product. Reasons are in [ARCHITECTURE.md](docs/ARCHITECTURE.md) Section 2.

No version numbers are fixed in the documents. Use the latest stable release of each tool at project start and let the lockfile record it.

## Folder structure

```text
doctor-qr/
  README.md          This file
  AGENTS.md          Rules for AI coding agents working in this repository
  docs/              All project documents
  drizzle/           Database migrations (SQL)
  messages/          Translated text: en.json, hi.json, ur.json
  content/           Privacy notice and terms
  scripts/           Seed script and local helpers
  supabase/          Local Supabase configuration
  src/
    app/             Pages and API routes
    components/      UI components
    domain/          Pure business rules: slots, capacity, turn time, queue
    services/        One function per user action
    db/              Schema, connection and all queries
    integrations/    WhatsApp, storage, QR code
    auth/            Sessions and role checks
    lib/             Shared helpers: errors, validation, time, logging
    i18n/            Language setup
  tests/
    unit/            Tests for business rules
    integration/     Tests for services and API against a real database
    e2e/             Browser tests of whole journeys
```

Three rules keep the code organized, and lint enforces them:

1. Business rules live only in `src/domain` and `src/services`.
2. Database queries live only in `src/db/queries`.
3. Browser code never imports from `src/db` or `src/integrations`.

## Getting started

Full, beginner-friendly instructions are in [SETUP.md](docs/SETUP.md). The short version follows.

### Prerequisites

| Tool | Notes |
|---|---|
| Git | |
| Node.js | Current LTS |
| pnpm | `npm install -g pnpm` |
| Docker Desktop | Must be running |
| Supabase CLI | Runs the local database, sign-in and storage |

On Windows, use WSL 2 and run everything inside it.

### Install

```bash
git clone <repository-url>
cd doctor-qr
pnpm install
cp .env.example .env.local
```

### Start local services and the database

```bash
supabase start          # first run downloads images and takes a few minutes
supabase status         # copy the printed URLs and keys into .env.local
pnpm db:migrate         # create the tables
pnpm db:seed            # load sample doctors and bookings
```

Local development needs **no outside accounts**. WhatsApp messages and sign-in codes are printed in the terminal instead of being sent.

## Running the project

### Development

```bash
supabase start
pnpm dev
```

Open `http://localhost:3000/d/demo0001` to see the sample doctor's booking page.

| To try | Go to |
|---|---|
| Patient booking | `http://localhost:3000/d/demo0001` |
| Doctor sign-in | `http://localhost:3000/doctor/sign-in`. Read the code from the terminal. |
| Database browser | `http://127.0.0.1:54323` |

### Production

Nobody deploys by hand. The pipeline does it:

1. Open a pull request. CI runs the checks and creates a preview site.
2. The owner merges to `main`.
3. The pipeline migrates and deploys **staging**, then runs smoke tests.
4. The owner approves the release.
5. The pipeline migrates and deploys **production**.

Setting up the staging and production environments is covered in [SETUP.md](docs/SETUP.md) Section 12 and [INTEGRATIONS.md](docs/INTEGRATIONS.md).

### Common commands

| Command | What it does |
|---|---|
| `pnpm dev` | Run the app locally |
| `pnpm build` | Check that a production build works |
| `pnpm lint` | Check code rules |
| `pnpm typecheck` | Check types |
| `pnpm test:unit` | Run business-rule tests |
| `pnpm test:integration` | Run service and API tests |
| `pnpm test:e2e` | Run browser tests |
| `pnpm db:generate` | Create a migration from a schema change |
| `pnpm db:migrate` | Apply migrations locally |
| `pnpm db:seed` | Load sample data |
| `pnpm db:reset` | Recreate the local database with sample data |

## Configuration

All settings come from environment variables. Copy `.env.example` to `.env.local` and fill it in. The app checks every variable at start and stops with a clear message if one is missing.

| Variable | Purpose |
|---|---|
| `APP_ENV` | `local`, `preview`, `staging` or `production` |
| `APP_URL` | The site's address. Used in booking links and QR codes. |
| `DATABASE_URL` | Database connection for the app |
| `DATABASE_URL_DIRECT` | Database connection for migrations |
| `SUPABASE_URL`, `SUPABASE_PUBLIC_KEY`, `SUPABASE_SECRET_KEY` | Sign-in and file storage |
| `AUTH_HOOK_SECRET` | Verifies sign-in code delivery requests |
| `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_APP_SECRET`, `WHATSAPP_WEBHOOK_VERIFY_TOKEN` | WhatsApp sending and delivery results. Empty locally. |
| `MESSAGING_MODE` | `log` prints messages, `allowlist` sends to test numbers only, `live` sends for real |
| `MESSAGING_ALLOWLIST` | Test numbers for `allowlist` mode |
| `CRON_SECRET` | Protects the scheduled job endpoint |
| `SENTRY_DSN` | Error monitoring. Empty locally. |

Important:

- **Never commit `.env.local`** or paste a secret anywhere.
- Locally, keep `MESSAGING_MODE=log`.
- Product settings such as the booking window and reminder time are constants in `src/domain/config.ts`, not environment variables.

Details: [SETUP.md](docs/SETUP.md) Section 5.

## Database

PostgreSQL with 13 tables. The schema is defined in [BACKEND.md](docs/BACKEND.md) Section 3. A separate DATABASE.md is planned and must match it.

| Group | Tables |
|---|---|
| People and clinics | `app_users`, `doctors`, `clinics`, `emergency_contacts` |
| Schedule | `working_periods`, `daily_limits`, `personal_time_blocks`, `doctor_days`, `closures` |
| Bookings | `bookings`, `queue_events`, `consent_records` |
| Messaging and limits | `messages`, `rate_limits` |

Things worth knowing before you touch it:

- **Slots, capacity, queue position and turn times are never stored.** They are calculated from the schedule and the bookings each time, so they cannot go out of date.
- The database itself guarantees **no double booking** and **no booking beyond the daily limit**.
- Row Level Security is on for every table. Only server code reaches the database.
- Migrations are generated from `src/db/schema.ts`, committed, and never edited after merging.

To change the schema: edit `src/db/schema.ts`, run `pnpm db:generate`, read the new SQL file, run `pnpm db:migrate`, run the tests, and commit both files together.

## API summary

REST and JSON under `/api/v1`. The full specification is [API.md](docs/API.md).

### Public booking (no sign-in)

| Method | Path | Purpose |
|---|---|---|
| GET | `/doctors/{doctorCode}` | Doctor's public profile |
| GET | `/doctors/{doctorCode}/days` | Availability for each day |
| GET | `/doctors/{doctorCode}/slots` | Open times for one date |
| POST | `/doctors/{doctorCode}/bookings` | Create a booking |

### Booking by private link

| Method | Path | Purpose |
|---|---|---|
| GET | `/bookings/{bookingToken}` | Status and live turn time |
| POST | `/bookings/{bookingToken}/reschedule` | Move the booking |
| POST | `/bookings/{bookingToken}/cancel` | Cancel the booking |

### Doctor (signed in)

| Method | Path | Purpose |
|---|---|---|
| GET, PATCH | `/doctor/profile` | View and update profile |
| POST | `/doctor/profile/photo` | Upload a photo |
| POST | `/doctor/onboarding/submit` | Send the profile for approval |
| GET, PUT | `/doctor/schedule` | Working hours, limits, personal time |
| GET | `/doctor/queue` | The queue for a date |
| POST | `/doctor/bookings/{id}/mark` | Mark done, late or no-show |
| POST | `/doctor/bookings/{id}/undo` | Undo the last mark |
| POST | `/doctor/emergencies` | Add an emergency patient |
| PUT | `/doctor/days/{date}/limit` | Change one day's limit |
| GET, POST | `/doctor/closures` | List closures, close a day or hours |
| POST | `/doctor/closures/preview` | Count bookings a closure would cancel |
| DELETE | `/doctor/closures/{id}` | Remove a closure |
| GET | `/doctor/qr` | Download the QR code |

### Admin (signed in, admin role)

| Method | Path | Purpose |
|---|---|---|
| GET | `/admin/doctors` | List doctors by status |
| POST | `/admin/doctors/{id}/approve` | Approve a doctor |
| POST | `/admin/doctors/{id}/suspend` | Suspend a doctor |
| GET | `/admin/messages` | List messages by status |

### Hooks and jobs

| Method | Path | Called by |
|---|---|---|
| GET, POST | `/api/hooks/whatsapp` | WhatsApp, with delivery results |
| POST | `/api/hooks/auth-sms` | The sign-in service, to deliver a code |
| POST | `/api/jobs/run` | The scheduler, every 5 minutes |

Every error has the same shape, with a stable `code` such as `slot_taken` or `day_full`.

## AI agents

**There are no AI agents inside the product.** Booking, the queue and turn times are fixed rules, and no patient data is sent to any AI service.

AI coding agents are used to **build** the project. [AGENTS.md](AGENTS.md) defines six roles:

| Role | Job |
|---|---|
| Planner | Turns a requirement into a small, clear task brief |
| Backend Builder | Schema, business rules, services, API routes |
| Frontend Builder | Pages and components, exactly as the design defines |
| Tester | Proves the work is correct and tries to break it |
| Reviewer | Checks the change against the documents and security rules, in a fresh session |
| Debugger | Finds root causes and makes the smallest fix |

The rules that matter most:

- Build only what the task says. Never decide an open decision.
- **Never touch production. Never send a real message. Never use real personal data.**
- Never weaken a test or a check to make it pass.
- The owner merges every pull request and approves every release.

Agents use MCP servers for the issue tracker, the local database (read-only), browser automation and documentation lookup. Setup is in [MCP.md](docs/MCP.md).

## How the product is used

### A patient books a visit

1. Scan the QR at the clinic.
2. Pick a time from the list.
3. Enter a name and phone number, and confirm.
4. See the turn ticket with an estimated time range. A WhatsApp message arrives with a private link.
5. Open the link any time to see the latest estimate, get directions, reschedule or cancel.

### A doctor sets up

1. Sign in with a phone number and a one-time code.
2. Complete five short steps: about you, your clinic, your hours, protect your day, review.
3. Send for approval. The admin approves.
4. Download and print the QR.

### A doctor runs the day

1. Open Today's queue and see who is next.
2. Tap Done after each visit. Tap Late or No-show when a patient is not there.
3. Tap Add in the Emergency section when an emergency arrives.
4. Tap "Take fewer today" to lower the limit, or use Time off to close hours.

Waiting patients see their estimates change within 30 seconds.

## Testing

```bash
pnpm lint && pnpm typecheck && pnpm test:unit && pnpm test:integration
pnpm test:e2e
```

| Kind | What it protects |
|---|---|
| Unit | Slot, capacity, turn-time and queue rules, with a fixed clock |
| Integration | Services against a real database, including 20 parallel requests for one slot |
| End to end | Whole journeys at phone size, in English and Urdu |

Tests never send a real message. The complete guide is [TESTING.md](docs/TESTING.md). If something breaks, see [DEBUGGING.md](docs/DEBUGGING.md).

## Contributing

1. **Read first**: [PRD.md](docs/PRD.md) for what is being built, [ARCHITECTURE.md](docs/ARCHITECTURE.md) for how, and [AGENTS.md](AGENTS.md) Section 1 for the rules.
2. **Pick a task** from [PLAN.md](docs/PLAN.md). One task, one branch, one pull request. Branch names look like `t-11-create-booking`.
3. **Stay in scope.** Do not add features outside the first release without the owner's approval.
4. **Follow the layers.** Business rule first with unit tests, then service with integration tests, then route, then screen.
5. **Use the design system.** Only colors, sizes and components defined in [DESIGN.md](docs/DESIGN.md).
6. **Translate.** Every visible text goes in all three message files.
7. **Run the checks** before opening a pull request.
8. **Keep documents true.** If your change makes a document wrong, fix the document in the same pull request.
9. **Ask before adding a dependency.**
10. **Never commit secrets or real personal data.**

Commit messages start with the task ID and the requirement, for example: `T-14 FR-BOOK-10: enforce per-phone booking limit`.

Found a bug? Use the template in [TESTING.md](docs/TESTING.md) Section 15.2. Write a failing test before the fix.

## Roadmap

### Now: first release (about 14 weeks, then a 4-week pilot with 5 clinics)

| Phase | Outcome |
|---|---|
| 1. Foundation | Project, database, checks, design tokens |
| 2. Booking engine and patient flow | A patient can book and watch a live turn time |
| 3. The doctor's day | A doctor can run a full day's queue |
| 4. Doctor setup and admin | Onboarding, schedule, QR, approval |
| 5. Messaging, languages, legal pages | Real WhatsApp messages in three languages |
| 6. Hardening | Tested, accessible, fast, reviewed for security |
| 7. Launch | Live with pilot clinics |

### Next: after real clinics are using it

- Walk-in entry, waitlist, follow-up booking
- Live position ("3 patients before you") and leave-now alerts
- "I'm running late" button, grace time, scan to check in
- Receptionist login and clinics with several doctors
- SMS fallback, phone verification at booking, paid plan

### Later

- Doctor search, family profiles, visit history
- Reports, fees and payments
- Waiting-room display, calendar sync
- Health record, lab and pharmacy connections

Details and dates: [PLAN.md](docs/PLAN.md). Scope: [PRD.md](docs/PRD.md) Section 15.

## Documentation index

| Document | What it covers |
|---|---|
| [PRD.md](docs/PRD.md) | What the product does and why. The source of truth. |
| [DESIGN.md](docs/DESIGN.md) | Visual design, components, screens, accessibility |
| [ARCHITECTURE.md](docs/ARCHITECTURE.md) | Stack, layers, data flow, security boundaries |
| [BACKEND.md](docs/BACKEND.md) | Database schema, services, business logic |
| [API.md](docs/API.md) | Every endpoint, with requests, responses and errors |
| [AUTHENTICATION.md](docs/AUTHENTICATION.md) | Sign-in, sessions, roles and permissions |
| [INTEGRATIONS.md](docs/INTEGRATIONS.md) | WhatsApp, Supabase, hosting, monitoring |
| [FEATURES.md](docs/FEATURES.md) | Step-by-step guide for building each feature |
| [PLAN.md](docs/PLAN.md) | Phases, tasks, milestones and status |
| [SETUP.md](docs/SETUP.md) | Installing and running, from an empty machine |
| [TESTING.md](docs/TESTING.md) | Test strategy, scenarios, bug reporting |
| [DEBUGGING.md](docs/DEBUGGING.md) | Troubleshooting by symptom and by feature |
| [AGENTS.md](AGENTS.md) | Roles and rules for AI coding agents |
| [MCP.md](docs/MCP.md) | MCP servers for development agents |
| `docs/DECISIONS.md` | Answers to open decisions. Created at project start. |

When documents disagree, this is the order of authority: PRD, then DESIGN, then ARCHITECTURE, then the rest.

## Important things to know

- **Many decisions are still open.** Each document ends with a list of decisions that need the owner's approval. Work that depends on one must wait until its answer is recorded in `docs/DECISIONS.md`.
- **The domain name must be final before any QR is printed.** It is inside every QR code and cannot be changed afterwards.
- **WhatsApp approval takes time.** Business verification and message templates should be started in week 1.
- **Privacy and terms text must be reviewed by a lawyer** before launch.
- **All times are Indian Standard Time.** Every time conversion goes through `src/lib/clock.ts`.
- **Hindi and Urdu text needs a native-speaker check** before release.

## License

**Proprietary. All rights reserved.**

No license has been chosen for this project. Until the owner adds a `LICENSE` file, no permission is granted to use, copy, modify or distribute this code or these documents.

If the owner decides to open-source the project later, replace this section with the chosen license and add the `LICENSE` file.

## Contact

Project owner: *(add name and contact)*

For clinics taking part in the pilot: *(add support contact)*