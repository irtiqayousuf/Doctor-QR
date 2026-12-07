# PLAN.md: Doctor QR

| | |
|---|---|
| Product | Doctor QR (working name) |
| Document | Step-by-step implementation plan and task status |
| Depends on | PRD.md, DESIGN.md, ARCHITECTURE.md, BACKEND.md, API.md, AGENTS.md (all v0.1) |
| Version | 0.1 (draft) |
| Date | 2 December 2026 |

## 0. How to use this file

- This is the task list that AGENTS.md refers to. The Planner updates the **Status** column. Nobody else changes task rows without the owner's agreement.
- Statuses: `Not started`, `In progress`, `In test`, `In review`, `Done`, `Blocked` (with the reason in Section 14).
- Every task runs through the pipeline in AGENTS.md Section 8: brief, build, test, review, owner merges.
- Task IDs: `O-` owner tasks (no code), `A-` agent and MCP setup, `T-` build tasks. IDs are never reused.
- Requirement, screen and endpoint references point to PRD.md, DESIGN.md and API.md. "ARCH" is ARCHITECTURE.md, "BE" is BACKEND.md.
- DATABASE.md did not exist when this was written. Task T-02 creates it from BE Section 3.

### 0.1 Sizing

| Effort | Meaning |
|---|---|
| S | Up to half a day |
| M | About 1 day |
| L | About 2 days |

Effort covers building, testing and review for **one developer working with coding agents** (ARCH AA-1). These are planning figures, not commitments. Expect to adjust them after Phase 1.

| Priority | Meaning |
|---|---|
| High | MVP cannot launch without it |
| Medium | Needed for launch, but a simpler version would do |
| Low | Can slip past launch if time runs out |

---

## 1. Timeline and phases

About **14 weeks to launch**, then a 4-week pilot.

| Phase | Name | Weeks | Outcome |
|---|---|---|---|
| 0 | Decisions and long-lead items | 1, then in the background | Blocking decisions answered. Slow outside processes started. |
| 1 | Foundation | 1 to 2 | Empty app with database, checks, design tokens and base components |
| 2 | Booking engine and patient flow | 3 to 5 | A patient can book with a seeded doctor and watch a live turn time |
| 3 | The doctor's day | 6 to 7 | A doctor can sign in and run a full day's queue |
| 4 | Doctor setup and admin | 8 to 9 | A new doctor can onboard, be approved and print a QR |
| 5 | Messaging, languages and legal pages | 10 to 11 | Real WhatsApp messages on staging, in three languages |
| 6 | Hardening | 12 to 13 | Tested, accessible, fast, reviewed for security |
| 7 | Production and launch | 14 | Live with pilot clinics |
| 8 | Pilot | 15 to 18 | Success criteria measured (PRD Section 16) |

```mermaid
flowchart LR
    P0["Phase 0<br/>Decisions and<br/>long-lead items"] --> P1["Phase 1<br/>Foundation"]
    P1 --> P2["Phase 2<br/>Booking engine<br/>and patient flow"]
    P2 --> P3["Phase 3<br/>Doctor's day"]
    P3 --> P4["Phase 4<br/>Doctor setup<br/>and admin"]
    P4 --> P5["Phase 5<br/>Messaging, languages,<br/>legal pages"]
    P5 --> P6["Phase 6<br/>Hardening"]
    P6 --> P7["Phase 7<br/>Production<br/>and launch"]
    P7 --> P8["Phase 8<br/>Pilot"]
    P0 -. "WhatsApp approval" .-> P5
    P0 -. "legal text, pilot clinics" .-> P7
```

### 1.1 The critical path

Three things outside the code decide the launch date. All three start in week 1.

| Chain | Why it is slow |
|---|---|
| Business verification, then WhatsApp account, then template approval (O-03, O-08) | Each step waits on the provider. Nothing in Phase 5 can be tested for real without it. |
| Lawyer review of privacy notice and terms (O-05) | The product cannot launch with placeholder legal text (PRD D-9) |
| Recruiting 5 pilot clinics (O-07) | Launch without clinics is not a launch |

## 2. Tech stack and tools

Defined in ARCH Section 2. Listed here so the plan stands alone.

| Area | Choice |
|---|---|
| Language and framework | TypeScript (strict), Next.js with the App Router |
| Styling and UI | Tailwind CSS with DESIGN.md tokens, Radix UI for dialog and sheet, Lucide icons |
| Translation | next-intl, with English, Hindi and Urdu message files |
| Validation | Zod |
| Database | PostgreSQL on Supabase (Mumbai), Drizzle ORM |
| Auth and storage | Supabase Auth, Supabase Storage |
| Hosting | Vercel (Mumbai) |
| Messaging | WhatsApp Cloud API |
| Scheduler | Supabase Cron |
| Monitoring | Sentry |
| Tests | Vitest, Playwright |
| CI | GitHub Actions |
| Package manager | pnpm |
| Development agents | Six roles as defined in AGENTS.md, with MCP servers per AGENTS.md Section 4 |

Versions: latest stable at project start, pinned in the lockfile (BE Section 2.1).

## 3. Phase 0: Decisions and long-lead items

**Goal**: remove everything that would stop agents or delay launch. These are owner tasks.

| ID | Task | Refs | Depends on | Priority | Effort | Status |
|---|---|---|---|---|---|---|
| O-01 | Create `docs/DECISIONS.md` and record answers to the decisions in 3.1 | AGENTS AG-4 | | High | M | Not started |
| O-02 | Buy the domain. It is printed inside every QR and can never change. | ARCH AA-4 | | High | S | Not started |
| O-03 | Start business verification and create the WhatsApp Business account | ARCH AA-3, V-2 | | High | L, plus waiting | Not started |
| O-04 | Create accounts: code repository, hosting, database (staging and production projects), error monitoring. Confirm plan features. | ARCH V-3, V-4, AD-5 | | High | M | Not started |
| O-05 | Engage a lawyer for the privacy notice, terms, consent wording and retention period | PRD D-9 | | High | S, plus waiting | Not started |
| O-06 | Find native-speaker reviewers for Hindi and Urdu | AGENTS AG-5 | | Medium | S | Not started |
| O-07 | Recruit 5 pilot clinics and agree a start date | PRD D-10 | | High | L, ongoing | Not started |
| O-08 | Write the 5 message templates in 3 languages and submit them for approval | BE Section 3 `messages`, API Section 15 | O-03, O-06 | High | M, plus waiting | Not started |

### 3.1 Decisions and when they are needed

| Needed before | Decisions |
|---|---|
| Phase 1 starts | ARCH AD-1 (stack), AD-5 (paid plans), AD-6 (Sentry), AD-7 (Mumbai). AGENTS AG-1, AG-2, AG-3, AG-4. DESIGN DD-1 (typefaces), DD-6 (palette, decided), DD-7 (no logo), DD-8 (dark theme, decided). |
| Phase 2 starts | PRD D-1 (booking model), D-8 (Urdu in MVP). DESIGN DD-2 (Nastaliq), DD-3 (Western digits). API AP-4 (name on status page). |
| Phase 3 starts | PRD D-3 and ARCH AD-2 (doctor sign-in), **D-5 (walk-in entry)**, D-11 (late patients). API AP-5 (doctors see phone numbers). |
| Phase 4 starts | PRD D-6 (manual approval), D-7 (free plan limit). DESIGN DD-5 (approval time promised). BE BD-4 (suspension does not cancel bookings). |
| Phase 5 starts | PRD D-4 and ARCH AD-4 (WhatsApp direct). DESIGN DD-4 (Terms page). |
| Launch | PRD D-2 (OTP at booking stays out), D-9 (legal review complete), D-10 (pilot targets). This plan's PL-1 (Section 13). |

### Milestone M0

- [ ] `docs/DECISIONS.md` exists with all "Phase 1" and "Phase 2" decisions answered
- [ ] Domain bought
- [ ] Business verification submitted
- [ ] All accounts created, with plans confirmed against ARCH V-3 and V-4
- [ ] Lawyer engaged

## 4. Phase 1: Foundation (weeks 1 to 2)

**Goal**: a deployable empty app where every later task has somewhere to go, and every rule is enforced by a tool.

### 4.1 Project, database and backend setup

| ID | Task | Role | Refs | Depends on | Priority | Effort | Status |
|---|---|---|---|---|---|---|---|
| T-01 | Create the repository: Next.js, strict TypeScript, pnpm scripts, formatter, lint with the import rules, Node version pinned, folder structure | Backend | ARCH 8, 8.1. BE 2.2 | O-04 | High | M | Not started |
| T-02 | Place all documents in `docs/`. Write DATABASE.md from BE Section 3 and SETUP.md from BE Sections 14 and 15. | Backend | BE 3, 14, 15 | T-01 | Medium | S | Not started |
| T-03 | Environment validation at start-up and `.env.example` | Backend | ARCH 14. BE 14 | T-01 | High | S | Not started |
| T-04 | Local database, Drizzle setup, the 5 initial migrations (13 tables, constraints, indexes, Row Level Security), and the test that fails if any table has it off | Backend | BE 3, 4, 5 | T-01 | High | L | Not started |
| T-05 | Seed script with the environment guard | Backend | BE 6 | T-04 | Medium | M | Not started |
| T-06 | Core library: typed errors, route wrapper, logger, clock and IST helpers, ID generators, shared schemas, rate limiter | Backend | BE 8.5, 11, 12. API 2.4, 12 | T-03, T-04 | High | L | Not started |
| T-07 | CI: lint, type check, unit, integration, bundle size. Preview site for each pull request. | Backend | ARCH 17, 18 | T-01 | High | M | Not started |

### 4.2 Frontend setup

| ID | Task | Role | Refs | Depends on | Priority | Effort | Status |
|---|---|---|---|---|---|---|---|
| T-08 | Design tokens in the theme, font loading per language, translation setup with 3 message files, language cookie, right-to-left direction, lint rule against raw color and spacing values | Frontend | DESIGN 2, 3, 4, 12.1. ARCH 4 | T-01 | High | M | Not started |
| T-09 | Base components: buttons, form controls, rows, status tag, token badge, bottom sheet, confirm dialog, toast, banner, skeleton, status page block, top bar, language switch, sticky action bar | Frontend | DESIGN 5 | T-08 | High | L | Not started |

### 4.3 Agents and MCP setup

| ID | Task | Role | Refs | Depends on | Priority | Effort | Status |
|---|---|---|---|---|---|---|---|
| A-01 | Connect development MCP servers with least access: issue tracker, local database, browser automation, documentation lookup | Owner | AGENTS 4 | T-01, T-04 | High | S | Not started |
| A-02 | Configure the six role prompts from AGENTS.md Section 7, with Section 1 always included | Owner | AGENTS 7 | T-01 | High | S | Not started |
| A-03 | Dry run: take one small task (T-03) through the full pipeline, including a fresh-session review. Fix what was unclear in AGENTS.md. | All | AGENTS 8 | A-01, A-02 | High | S | Not started |

### Milestone M1: Foundation ready

- [ ] `pnpm dev` shows a page styled with the design tokens, in English, Hindi and Urdu
- [ ] `pnpm db:reset` creates all 13 tables and loads seed data
- [ ] CI is green and blocks a pull request that breaks a layer rule
- [ ] A preview site is created for a pull request
- [ ] One task has gone through the whole agent pipeline
- [ ] **Deliverables**: repository, DATABASE.md, SETUP.md, CI pipeline, component set

## 5. Phase 2: Booking engine and patient flow (weeks 3 to 5)

**Goal**: the heart of the product. A patient scans, books and watches an honest turn time. Doctors come from seed data, and messages are only logged.

Domain rules are built and tested first, because every later screen depends on them being right.

| ID | Task | Role | Refs | Depends on | Priority | Effort | Status |
|---|---|---|---|---|---|---|---|
| T-10 | Domain rules: slot generation, capacity, reserved slot placement and release, with table-style unit tests | Backend | FR-MODEL-01, 02. FR-EMG-02, 03. BE 8.3 | T-06 | High | L | Not started |
| T-15 | Domain rules: booking window, phone limit, change cutoff, queue order and allowed status changes | Backend | FR-BOOK-03, 10, 12. FR-QUEUE-01 to 04 | T-06 | High | S | Not started |
| T-12 | Day-state service. Public endpoints: profile, days, slots. | Backend | API 5.1 to 5.3. BE 5.2, 8.4 | T-10, T-15 | High | M | Not started |
| T-11 | Create booking: day lock, request key, consent record, message row. Endpoint. Concurrency tests for one slot and for the last place under the limit. | Backend | FR-BOOK-06 to 11. NFR-03, 07. API 5.4. BE 8.1, 10.1 | T-12 | High | L | Not started |
| T-13 | P-1 Booking page: doctor header, safety notice, day tabs, slot grid, all empty and error states | Frontend | P-1. DESIGN 13.1. PRD 14 | T-09, T-12 | High | L | Not started |
| T-14 | P-2 Confirm details: form, consent line, safe retry, hand-over to status page | Frontend | P-2. FR-BOOK-07, 08 | T-11, T-13 | High | M | Not started |
| T-20 | Domain rule: turn time estimate and range, with all cases in BE 15.4 | Backend | FR-TURN-02, 03. BE 8.3 | T-15 | High | L | Not started |
| T-21 | Booking status endpoint | Backend | API 6.1, 6.2. BE 10.2 | T-11, T-20 | High | S | Not started |
| T-22 | P-3 Booking status: turn ticket with its five states, polling, directions, clinic details | Frontend | P-3. DESIGN 5.1, 13.1. FR-TURN-01 to 07 | T-14, T-21 | High | L | Not started |
| T-16 | Reschedule and cancel services and endpoints | Backend | FR-BOOK-12, 13. API 6.3, 6.4. BE 10.3, 10.4 | T-11 | High | M | Not started |
| T-17 | P-4 Reschedule and P-5 Cancel | Frontend | P-4, P-5 | T-16, T-22 | Medium | M | Not started |
| T-18 | Unavailable, not-found and error pages | Frontend | P-7. DESIGN 14 | T-09 | Medium | S | Not started |
| T-23 | End-to-end tests for journeys J1, J2, J3 at phone size, in English and Urdu | Tester | PRD 7. ARCH 17 | T-17, T-18 | High | M | Not started |

### Milestone M2: A patient can book

- [ ] Scanning the seeded doctor's QR leads to a confirmed booking in three taps
- [ ] 20 parallel requests for one slot produce exactly one booking
- [ ] The turn time moves when seed data is changed to make the doctor late
- [ ] Reschedule and cancel work, and the freed slot reappears
- [ ] The whole flow works in Urdu, right to left, on a 360-wide screen
- [ ] The patient page is inside the JavaScript budget (ARCH 4.2)
- [ ] **Deliverables**: 7 public and token endpoints, screens P-1 to P-5 and P-7, journey tests

## 6. Phase 3: The doctor's day (weeks 6 to 7)

**Goal**: a doctor signs in and runs a real day: next patient, done, late, no-show, emergencies, fewer patients today, closing hours.

| ID | Task | Role | Refs | Depends on | Priority | Effort | Status |
|---|---|---|---|---|---|---|---|
| T-40 | Authentication: sign-in with a one-time code, sessions, middleware, role checks, account creation at first sign-in, code delivery hook in log mode. Use email codes if ARCH V-1 fails. | Backend | ARCH 10. API 3, 9.3. BE 10.10 | T-06 | High | L | Not started |
| T-41 | D-1 Sign in, and the doctor shell with bottom navigation and desktop rail | Frontend | D-1. DESIGN 6.2 | T-09, T-40 | High | M | Not started |
| T-42 | Queue service and endpoint | Backend | API 7.7. FR-QUEUE-01, 02, 05 | T-20, T-40 | High | M | Not started |
| T-43 | Mark visit and undo, with ownership tests | Backend | FR-QUEUE-03, 04, 07. API 7.8, 7.9. BE 10.5 | T-42 | High | M | Not started |
| T-44 | Add emergency | Backend | FR-EMG-04 to 07. API 7.10 | T-42 | High | S | Not started |
| T-45 | Quick adjust | Backend | FR-DAY-05, 06. API 7.11. BE 10.7 | T-42 | High | S | Not started |
| T-46 | D-3 Today's queue: sections, one-tap actions, undo toast, quick adjust sheet, add emergency sheet, polling, upcoming days | Frontend | D-3. DESIGN 13.2, 9.3 | T-41, T-43, T-44, T-45 | High | L | Not started |
| T-47 | Closures: list, preview, create with count check, delete | Backend | FR-DAY-08, 09. API 7.12 to 7.15. BE 10.8 | T-42 | High | M | Not started |
| T-48 | D-5 Time off screen with the confirm dialog | Frontend | D-5 | T-46, T-47 | Medium | M | Not started |
| T-49 | End-to-end tests for J5, J6, J7. Test that one doctor cannot see or change another's bookings. | Tester | PRD 7. ARCH 17 | T-48 | High | M | Not started |

### 6.1 Conditional: walk-in entry

Build these only if PRD decision D-5 is approved. They add about 2.5 days.

| ID | Task | Role | Refs | Depends on | Priority | Effort | Status |
|---|---|---|---|---|---|---|---|
| T-30 | Walk-in service and endpoint: next open slot, counts toward the limit | Backend | PRD D-5. API 17 | T-42, D-5 approved | High if approved | M | Not started |
| T-31 | Update PRD, DESIGN, API and BACKEND documents for walk-in | Backend | | T-30 | High if approved | S | Not started |
| T-32 | Walk-in entry on D-3 | Frontend | AGENTS 15.4 | T-46, T-30 | High if approved | M | Not started |

### Milestone M3: A doctor can run a day

- [ ] A doctor signs in with a code read from the terminal log
- [ ] Marking a visit updates the queue, and the patient's status page follows within 30 seconds
- [ ] Undo restores the previous status
- [ ] An emergency appears at the top and shifts estimates
- [ ] Lowering today's limit closes open slots at once and keeps existing bookings
- [ ] Closing hours cancels the right bookings after the count is confirmed
- [ ] **Deliverables**: sign-in, 9 doctor endpoints, screens D-1, D-3, D-5

## 7. Phase 4: Doctor setup and admin (weeks 8 to 9)

**Goal**: a new doctor goes from first sign-in to a printed QR without help, and the admin controls who goes public.

| ID | Task | Role | Refs | Depends on | Priority | Effort | Status |
|---|---|---|---|---|---|---|---|
| T-50 | Profile services and endpoints: read, update, onboarding steps, submit for approval | Backend | FR-PROF-01, 02, 05. API 7.1, 7.2, 7.4 | T-40 | High | M | Not started |
| T-51 | Photo upload: content check, resize, metadata removal, storage | Backend | API 7.3, 11.1 | T-50 | Medium | M | Not started |
| T-52 | Schedule services and endpoints with capacity preview | Backend | FR-DAY-01 to 04, 07, 10. API 7.5, 7.6. BE 10.9 | T-10, T-40 | High | M | Not started |
| T-53 | D-2 Onboarding: five steps, defaults, resume, sent-for-approval screen, "not live yet" banner | Frontend | D-2. DESIGN 16.2 | T-41, T-50, T-52 | High | L | Not started |
| T-54 | D-4 Schedule and limits | Frontend | D-4. DESIGN 13.2 | T-52, T-53 | High | L | Not started |
| T-55 | D-6 Profile and clinic, D-8 Account | Frontend | D-6, D-8 | T-50, T-51 | Medium | M | Not started |
| T-56 | QR generation endpoint, D-7 My QR, and the printable sheet in three languages | Both | FR-PROF-03, 04. API 7.16, 11.2 | T-50 | High | M | Not started |
| T-57 | Admin services and endpoints: list, approve, suspend, messages list | Backend | API 8. PRD D-6 | T-40 | High | M | Not started |
| T-58 | A-1 Doctors list | Frontend | A-1 | T-57 | Medium | S | Not started |
| T-59 | End-to-end test: onboard, approve, booking page goes live, book | Tester | PRD J4 | T-54, T-56, T-58 | High | M | Not started |

### Milestone M4: A doctor can onboard

- [ ] A new doctor completes onboarding on a phone in under 5 minutes (DESIGN 16.2)
- [ ] The booking page is unavailable before approval and live after it
- [ ] A schedule change shows the new capacity for each weekday
- [ ] The downloaded QR opens the booking page, and stays the same after profile edits
- [ ] The product now works end to end without seed data
- [ ] **Deliverables**: 11 doctor and admin endpoints, screens D-2, D-4, D-6, D-7, D-8, A-1

## 8. Phase 5: Messaging, languages and legal pages (weeks 10 to 11)

**Goal**: real messages reach real phones on staging, and all patient text is checked in three languages.

| ID | Task | Role | Refs | Depends on | Priority | Effort | Status |
|---|---|---|---|---|---|---|---|
| T-68 | Staging environment: database project, variables, migrations applied by the pipeline, scheduler, MCP read access for error monitoring and hosting logs | Backend, Owner | ARCH 14.1, 18. AGENTS 4 | O-04, T-07 | High | M | Not started |
| T-60 | Messaging interface, fake provider, template definitions, WhatsApp client, the three sending modes | Backend | ARCH 12.1. FR-MSG-01, 03, 04 | T-11, O-03 | High | M | Not started |
| T-61 | Send after commit, batch sending with safe claiming, retry timing, stop after maximum attempts | Backend | FR-MSG-05. BE 9.4, 10.11 | T-60 | High | M | Not started |
| T-62 | Scheduled job: reminders, anonymization, cleanup. Scheduler configured. | Backend | FR-MSG-02. API 9.4. ARCH V-5 | T-61, T-68 | High | M | Not started |
| T-63 | Delivery webhook: handshake, signature check, status updates | Backend | API 9.1, 9.2. BE 10.12 | T-61, T-68 | High | M | Not started |
| T-64 | Sign-in codes delivered over WhatsApp for real | Backend | ARCH AD-2, V-1 | T-60, O-08 | High | S | Not started |
| T-65 | Long-text layout, P-6 Privacy and P-8 Terms, with clearly marked placeholder text until the lawyer's text arrives | Frontend | DESIGN 15. PRD FR-TRUST-01 | T-09 | Medium | S | Not started |
| T-66 | Complete Hindi and Urdu message files. Apply native reviewers' corrections. | Frontend, Owner | FR-MSG-06. AGENTS AG-5 | O-06, all screens | High | M | Not started |
| T-67 | "Message not sent" state on P-3, and failed messages visible on A-1 | Frontend | FR-MSG-05. NFR-14 | T-61, T-22, T-58 | Medium | S | Not started |

### Milestone M5: Messages flow

- [ ] On staging, a booking sends a WhatsApp confirmation to an allowlisted number in the booking's language
- [ ] A reminder arrives about 60 minutes before the slot
- [ ] Closing a day messages each affected patient
- [ ] A failed send leaves the booking intact, retries, and appears on the admin screen
- [ ] A doctor signs in on staging with a code received on WhatsApp
- [ ] Hindi and Urdu text has been reviewed by native speakers
- [ ] **Deliverables**: staging environment, messaging system, privacy and terms pages

**If template approval (O-08) is late**: finish T-60 to T-63 against the fake provider, move on to Phase 6, and return to the live checks when approval arrives. Launch waits for it.

## 9. Phase 6: Hardening (weeks 12 to 13)

**Goal**: find the problems before the clinics do. Week 12 is for finding, week 13 for fixing.

| ID | Task | Role | Refs | Depends on | Priority | Effort | Status |
|---|---|---|---|---|---|---|---|
| T-70 | Audit against the mandatory test list and fill every gap | Tester | BE 15.4 | Phases 2 to 5 | High | M | Not started |
| T-71 | Accessibility: automated checks on every screen, then a manual pass with a screen reader, keyboard, and text at 200% | Tester | DESIGN 12. NFR-10 | Phases 2 to 5 | High | M | Not started |
| T-72 | Performance: booking page on a throttled 3G connection, bundle budget, query plans for the status poll, queue and reminder queries | Tester, Backend | NFR-01, 02. BE 4.2 | Phases 2 to 5 | High | M | Not started |
| T-73 | Security review of the whole codebase by a fresh Reviewer session: boundaries, headers, rate limits, logs, dependency audit | Reviewer | ARCH 16. API 16. AGENTS 9.3 | Phases 2 to 5 | High | M | Not started |
| T-74 | Real-device testing: a low-cost Android phone, iOS Safari, the WhatsApp in-app browser, two QR scanner apps | Owner, Tester | NFR-04 | T-68 | High | M | Not started |
| T-75 | Error monitoring with personal data removed, alerts for new errors, uptime check on the booking page | Backend | NFR-14. ARCH 18.2 | T-68 | High | S | Not started |
| T-76 | README, and a pass to make every document match what was built | Backend | AGENTS rule 10 | All | Medium | S | Not started |
| T-77 | Fix everything rated blocker or should-fix from T-70 to T-74 | Builders | | T-70 to T-74 | High | L or more | Not started |

### Milestone M6: Ready for real users

- [ ] Every item in BE 15.4 has a passing test
- [ ] No blocker findings remain from the security review
- [ ] Automated accessibility checks pass on every screen
- [ ] The booking page is usable within 3 seconds on throttled 3G
- [ ] The full flow works on each real device and in-app browser tested
- [ ] A test error on staging appears in error monitoring with no personal data
- [ ] **Deliverables**: test audit, accessibility report, performance report, security review report

## 10. Phase 7: Production and launch (week 14)

| ID | Task | Role | Refs | Depends on | Priority | Effort | Status |
|---|---|---|---|---|---|---|---|
| T-80 | Production environment: database project, hosting, domain, variables, scheduler, webhook, daily backups | Owner, Backend | ARCH 14.1. NFR-13 | O-02, O-04, M6 | High | M | Not started |
| T-81 | Release pipeline with migration step and manual approval. Rehearse a code rollback and a database restore on staging. | Backend | ARCH 18. AD-3 | T-80 | High | M | Not started |
| T-82 | First production release, smoke tests, creation of the first admin | Owner, Backend | BE 6 | T-81 | High | S | Not started |
| T-83 | Final legal text in place and placeholders removed. Approved templates confirmed in production. | Owner, Frontend | PRD D-9 | O-05, O-08, T-65 | High | S | Not started |
| T-85 | Saved read-only queries for the pilot's success measures, run by the owner | Backend | PRD 16 | T-80 | Medium | M | Not started |
| O-09 | Onboard the pilot clinics: create accounts with them, approve, print QR sheets, show staff the queue screen | Owner | PRD D-10 | T-82, O-07 | High | L | Not started |

### Launch checklist (go or no-go)

- [ ] Milestones M1 to M6 complete
- [ ] All "Launch" decisions in Section 3.1 recorded
- [ ] Lawyer-approved privacy notice and terms are live in all three languages
- [ ] All WhatsApp templates approved, and a real message received from production
- [ ] Production variables validated at start-up, with `MESSAGING_MODE` set to `live`
- [ ] Backups on, and a restore rehearsed
- [ ] Rollback rehearsed
- [ ] Error alerts and uptime check reaching the owner's phone
- [ ] No development agent or MCP server holds any production credential (AGENTS 9.1)
- [ ] At least one clinic ready to start, with a printed QR that scans to the live page
- [ ] A support contact for clinics agreed

### Milestone M7: Live

- [ ] First real booking made by a real patient
- [ ] **Deliverables**: production system, release pipeline, pilot clinics onboarded

## 11. Phase 8: Pilot (weeks 15 to 18)

| ID | Task | Role | Refs | Depends on | Priority | Effort | Status |
|---|---|---|---|---|---|---|---|
| O-10 | Daily: check errors and failed messages. Speak to each clinic in the first three days. | Owner | NFR-14 | M7 | High | Ongoing | Not started |
| O-11 | Weekly: run the success-measure queries and compare with targets | Owner | PRD 16. T-85 | M7 | High | S each week | Not started |
| T-90 | Bug fixes through the Debugger pipeline, released outside clinic hours | Debugger | AGENTS 15.3 | M7 | High | As needed | Not started |
| O-12 | End of pilot: review results, decide which "Next" features to build first, update PRD.md | Owner | PRD 15 | Week 18 | High | M | Not started |

### Milestone M8: Pilot complete

- [ ] Four weeks of real use across the pilot clinics
- [ ] Each success criterion in PRD Section 16 measured and recorded
- [ ] A written decision on what to build next

## 12. Task dependencies at a glance

| To start this | These must be done |
|---|---|
| Any build task | T-01, and the decisions for that phase |
| Any backend task | T-04 (database), T-06 (core library) |
| Any screen | T-08 (tokens), T-09 (components), and the endpoints it calls documented in API.md |
| Create booking (T-11) | T-10 (slots and capacity), T-12 (day state) |
| Turn time (T-20) | T-15 (queue order) |
| Any doctor endpoint | T-40 (authentication) |
| Queue screen (T-46) | T-42 to T-45 |
| Onboarding (T-53) | T-50 (profile), T-52 (schedule) |
| Real messages (T-64, M5) | O-03 and O-08 (verification and template approval), T-68 (staging) |
| Hardening (Phase 6) | Phases 2 to 5 |
| Launch | M6, O-05 (legal), O-07 (clinics), O-08 (templates) |

**What can run in parallel**

- All owner tasks in Phase 0 run alongside Phases 1 to 5.
- Frontend and backend tasks in the same phase can overlap once the endpoint is fixed in API.md (AGENTS 8.2).
- T-18 and T-65 depend only on base components and can fill gaps.
- Tasks that change `src/db/schema.ts`, `src/lib/schemas.ts` or `src/domain/config.ts` run one at a time (AGENTS 14).

## 13. Risks and open items

### 13.1 Risks

| Risk | Effect | Likelihood | What to do |
|---|---|---|---|
| WhatsApp verification or template approval is slow or rejected | Launch slips | High | Start in week 1. Build against the fake provider. Fall back to a reseller if direct setup stalls (PRD D-4). |
| Sign-in codes cannot be sent over WhatsApp (ARCH V-1) | Doctor sign-in needs another method | Medium | Email codes are the planned fallback. Decide by the start of Phase 3. |
| Doctors do not mark visits in real time | Turn times become wrong and trust is lost | High | Keep marking to one tap. Watch this measure from day one of the pilot. Train staff at onboarding. |
| Most clinic patients are walk-ins | The queue is incomplete and estimates are wrong | High | Decide PRD D-5 before Phase 3. The plan reserves T-30 to T-32. |
| Fake bookings fill a doctor's day | Doctors lose real patients | Medium | Per-phone limits are in MVP. Be ready to bring OTP forward (PRD D-2). |
| Legal review takes longer than expected | Launch slips | Medium | Engage in week 1. Supply the lawyer with PRD Sections 9.9 and 12. |
| Estimates in this plan are too low | Later phases slip | Medium | Re-plan after M1 and M2 using actual times. Cut Medium-priority tasks before moving the launch. |
| Urdu layout and fonts cause late rework | Phase 5 or 6 slips | Medium | Urdu is tested from the first screen (T-13, T-23), not at the end. |
| Pilot clinics are not ready at launch | Nothing to measure | Medium | Recruit from week 1. Aim for 7 to get 5. |
| Agents build beyond scope or drift from the documents | Wasted time, inconsistent product | Medium | Small briefs, fresh-session review, and the 2-round-trip rule (AGENTS 8.2) |

### 13.2 What to cut first if time runs short

In this order. None of these blocks the core promise.

1. T-51 photo upload. Profiles show initials.
2. T-48 Time off screen for partial hours. Keep whole-day closure only.
3. T-17 reschedule screen. Patients cancel and book again.
4. T-55 profile editing after onboarding. The admin edits on request during the pilot.

### 13.3 Open items raised by this plan

| ID | Item | Recommendation |
|---|---|---|
| PL-1 | Two pilot measures in PRD Section 16 cannot be calculated from stored data: time from scan to confirmed booking, and booking completion rate. Nothing records when a patient opened the page or tapped a slot. | Measure both by watching 20 to 30 real bookings in clinics during the pilot. Adding event tracking would need a PRD change and a privacy review. |
| PL-2 | DATABASE.md, SETUP.md and the MCP connection guide were not written when this plan was made | T-02 creates the first two. The owner supplies the MCP guide before A-01. |
| PL-3 | Conditional walk-in tasks add about 2.5 days to Phase 3 if D-5 is approved | Decide before week 6 |

## 14. Blocked tasks

Record any blocked task here with the reason and what would unblock it.

| ID | Blocked since | Reason | Needs |
|---|---|---|---|
| | | | |

## 15. Progress summary

Updated by the Planner at the end of each phase.

| Milestone | Target week | Actual | Notes |
|---|---|---|---|
| M0 Decisions and long-lead items started | 1 | | |
| M1 Foundation ready | 2 | | |
| M2 A patient can book | 5 | | |
| M3 A doctor can run a day | 7 | | |
| M4 A doctor can onboard | 9 | | |
| M5 Messages flow | 11 | | |
| M6 Ready for real users | 13 | | |
| M7 Live | 14 | | |
| M8 Pilot complete | 18 | | |

---

*End of PLAN.md. Re-plan after M1 and M2 using the times tasks actually took.*