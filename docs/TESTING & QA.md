# TESTING.md: Doctor QR

| | |
|---|---|
| Product | Doctor QR (working name) |
| Document | Testing and QA guide |
| Depends on | PRD.md, DESIGN.md, ARCHITECTURE.md, BACKEND.md, API.md, AGENTS.md, PLAN.md, SETUP.md, FEATURES.md, AUTHENTICATION.md, MCP.md (all v0.1) |
| Version | 0.1 (draft) |
| Date | 2 December 2026 |

**How to read this document**

- "ARCH" is ARCHITECTURE.md and "BE" is BACKEND.md. This guide expands ARCH Section 17 and BE Section 15.
- DATABASE.md did not exist when this was written. Tables are defined in BE Section 3.
- Feature IDs (F-03) are from FEATURES.md, requirement IDs (FR-BOOK-10) from PRD.md, task IDs (T-23) from PLAN.md.
- **[TEST DECISION TD-n]** marks a choice that needs the owner's approval. They are listed in Section 20.
- Each feature's full checklist is in FEATURES.md. Section 14 here lists the key scenarios and how each is tested.

---

## 1. Testing strategy

### 1.1 Goals

1. **The hard guarantees never break**: no double booking, no booking beyond the daily limit, one doctor never sees another's data (NFR-07, FR-TRUST-04).
2. **The turn time is honest**: the estimate rule behaves exactly as PRD FR-TURN-02 and FR-TURN-03 define.
3. **A patient on a cheap phone and a weak signal can book**, in English, Hindi or Urdu.
4. **A failed message never costs a booking.**
5. **Every bug that reaches a clinic gets a test** before it is fixed.

### 1.2 Types of testing

| Type | Covers | Tool | Runs | Share of tests |
|---|---|---|---|---|
| Unit | Pure rules in `src/domain` | Vitest | Every push | Most |
| Integration | Services against a real database, including concurrency | Vitest and local PostgreSQL | Every push | Many |
| API | Routes: validation, access, error shape | Vitest, calling route handlers | Every push | Many |
| End to end | Whole journeys in a real browser | Playwright | Every pull request (core), nightly (full) | Few |
| Accessibility | Automated checks on every screen, plus manual | Playwright with an accessibility checker | With end to end, plus manual before launch | |
| Performance | Page weight, response times, query plans | Bundle check, browser tooling, load tool | CI (bundle), before launch (rest) | |
| Security | Access rules, input handling, dependencies, headers | Tests, audit tools, manual review | CI (part), before launch (full) | |
| Database | Constraints, migrations, backups | Vitest, pipeline, manual rehearsal | CI and before launch | |
| Manual | Real devices, in-app browsers, real WhatsApp, language quality | People | Before launch and each release | |

### 1.3 Principles

- **Test rules where they live.** Time and capacity logic is tested as pure functions, where every case is cheap. End-to-end tests prove the parts connect, not every rule.
- **The clock is always an argument.** Domain functions take `now`, so any moment can be tested (ARCH Section 17).
- **A real database for anything transactional.** Locks and constraints cannot be tested with a fake.
- **Never a real message.** Tests always use the fake messaging provider.
- **No test is weakened to pass** (AGENTS.md rule 7).
- **A test names what it protects.** Include the requirement ID in the test name where one applies.

## 2. Test environments

| Environment | Purpose | Data | Messaging | Who tests |
|---|---|---|---|---|
| Local | Development and all automated tests | Seed data and per-test data | `log` (fake provider) | Developer, agents |
| CI | Automated checks on every change | Fresh database per run | Fake provider | Pipeline |
| Preview | One per pull request. End-to-end tests and review. | Staging database | `log` | Pipeline, Tester, owner |
| Staging | Final check before release. Real WhatsApp to test numbers. | Disposable staging data | `allowlist` | Owner, Tester |
| Production | Real clinics | Real data | `live` | **Smoke tests only** (Section 2.3) |

### 2.1 Local test database

Integration and API tests must not disturb development data.

| Topic | Rule |
|---|---|
| Database | A separate database, `doctorqr_test`, on the local PostgreSQL server |
| Configuration | `.env.test` (not committed) with `DATABASE_URL` and `DATABASE_URL_DIRECT` pointing to it, `APP_ENV=local`, `MESSAGING_MODE=log` |
| Schema | Migrations are applied automatically before the test run |
| Isolation | Tables are emptied between test files. Each test creates the data it needs. |
| Parallelism | Integration tests run one file at a time, because they share one database |

Create it once:

```bash
psql "postgresql://postgres:postgres@127.0.0.1:54322/postgres" \
  -c "CREATE DATABASE doctorqr_test"
```

### 2.2 Staging

- Uses the staging database project and a WhatsApp test number (SETUP.md Section 12).
- Only numbers in `MESSAGING_ALLOWLIST` can receive messages.
- Staging data may be wiped at any time.

### 2.3 Production

No automated test writes to production. No agent touches production (AGENTS.md 9.1). After each release the owner runs **smoke checks**:

| Check | Expected |
|---|---|
| Sign-in page loads | Yes |
| An unknown doctor code | The unavailable page |
| An unknown address | The not-found page |
| `POST /api/jobs/run` without the secret | `401` |
| Error monitoring shows no new errors after release | None |
| The owner's own test profile: book, receive the WhatsApp confirmation, cancel | Works end to end |

**[TD-1]** The owner keeps one approved test profile in production, named clearly as a test, with a QR that is never printed. It is used only for the last check above.

## 3. Tools and frameworks

| Tool | Used for | Status |
|---|---|---|
| Vitest | Unit, integration and API tests | In the stack (ARCH Section 2) |
| Playwright | End-to-end tests at phone and desktop sizes | In the stack |
| Supabase CLI | Local database, sign-in and storage for tests | In the stack |
| Fake messaging provider | Captures messages in memory for assertions | Part of the app (`src/integrations/whatsapp/fake.ts`) |
| Bundle size check | Fails CI when patient pages exceed the JavaScript budget | Part of CI (PLAN T-07) |
| `@axe-core/playwright` | Automated accessibility checks inside end-to-end tests | **New development package. Needs approval. [TD-2]** |
| `@vitest/coverage-v8` | Coverage reports | **New development package. Needs approval. [TD-2]** |
| A load-testing tool such as k6 | Load test before launch | **Optional, run from a developer machine. Not a project dependency. [TD-3]** |
| `pnpm audit` | Known vulnerabilities in dependencies | Built in |
| Secret scanning | Stops committed secrets | The code host's built-in feature |
| `curl` | Manual API checks | No setup |
| Browser developer tools | Network throttling, performance and accessibility audits | No setup |
| MCP browser and database servers | Agent-driven verification on local and preview (MCP.md) | Development agents only |

Not used: Jest, Cypress, Postman, Pytest. Vitest and Playwright cover their roles for this stack, and one tool per job keeps the setup small.

## 4. Test data

### 4.1 Sources

| Source | Used by | Notes |
|---|---|---|
| Seed script (BE Section 6) | Manual testing and end-to-end tests | `pnpm db:seed`. Dates are relative to the day it runs. |
| Factories | Unit, integration and API tests | Small helper functions that build exactly the data a test needs |
| Fixed clock | Unit and integration tests | A chosen `now` passed to domain and service functions |
| Fake messaging provider | All automated tests | Records what would have been sent |

### 4.2 Seed data summary

| Item | Value |
|---|---|
| Doctor A, approved | Code `demo0001`. Monday to Saturday 10:00 to 14:00, 10-minute slots, limit 30, 3 emergency slots, lunch 12:00 to 12:30. |
| Doctor B, pending | Code `demo0002` |
| Doctor C, draft | Stopped at onboarding step 3 |
| Today, Doctor A | 4 done, 1 no-show, 1 late, 8 booked, 1 cancelled, 1 emergency waiting |
| Tomorrow, Doctor A | Full |
| Messages | 2 sent, 1 failed |

### 4.3 Factories

Kept in `tests/helpers/factories.ts`. Each takes optional overrides.

| Factory | Creates |
|---|---|
| `makeDoctor` | An approved doctor with a clinic |
| `makeSchedule` | Working periods, limits, personal time, slot length, reserved count |
| `makeBooking` | A booking in a given slot and status |
| `makeEmergency` | An emergency entry |
| `makeClosure` | A whole-day or partial closure |
| `at` | A fixed moment in IST from a date and time string, for use as `now` |

### 4.4 Rules for test data

- Names are obviously fake: "Test Patient", "Dr. Demo".
- Phone numbers come from the range `9000000001` to `9000000099`.
- **No real personal data in any test, fixture, screenshot or bug report.**
- A test never depends on data left by another test.
- A test never depends on the real date or time, except end-to-end tests, which assert on behavior and not on exact times.

### 4.5 Signing in during end-to-end tests

Codes are not sent locally. Use fixed test codes for the seeded doctors' numbers, configured in the local auth service settings. **Confirm the setting name in current docs.** If that is not available, a test helper reads the code from the fake messaging provider's captured output.

A shared Playwright setup step signs in once per role and saves the session for the other tests to reuse.

## 5. Unit testing guide

### 5.1 Scope

Everything in `src/domain`. These functions have no database, network or clock, so tests are fast and exact.

| Module | File | What to prove |
|---|---|---|
| Slots | `tests/unit/slots.test.ts` | FR-MODEL-01, FR-DAY-04, FR-DAY-08 |
| Reserved slots | `tests/unit/emergency.test.ts` | FR-EMG-02, FR-EMG-03 |
| Capacity | `tests/unit/capacity.test.ts` | FR-MODEL-02, FR-DAY-05, FR-DAY-06 |
| Estimate | `tests/unit/estimate.test.ts` | FR-TURN-02, FR-TURN-03 |
| Queue | `tests/unit/queue.test.ts` | FR-QUEUE-01 to 04 |
| Booking rules | `tests/unit/booking-rules.test.ts` | FR-BOOK-03, 10, 12 |
| Schemas | `tests/unit/schemas.test.ts` | Name, phone, date, time, map link rules (API.md Section 13) |

### 5.2 Style

- Table-style tests: one row per case, with inputs and the expected result.
- One behavior per test. The name says the rule and the requirement.
- Always pass `now` explicitly.

Example shape of a test (illustrative, not a full file):

```ts
describe("estimateDay (FR-TURN-02)", () => {
  it.each([
    { name: "doctor on time",        now: "10:00", slot: "10:40", expected: "10:40" },
    { name: "doctor 30 minutes late", now: "10:30", slot: "10:00", expected: "10:30" },
    { name: "pushed past lunch",      now: "11:55", slot: "12:00", expected: "12:30" },
  ])("$name", ({ now, slot, expected }) => {
    // build a one-day queue with makeBooking, call estimateDay with at(now),
    // and compare the estimate for the booking in `slot`
  });
});
```

### 5.3 Example test cases

**Slots**

| Case | Input | Expected |
|---|---|---|
| Simple day | 10:00 to 14:00, 10-minute slots | 24 slots, tokens 1 to 24 |
| Personal time | Same, lunch 12:00 to 12:30 | 21 slots, none between 12:00 and 12:30 |
| Hard stop | 10:00 to 13:55, 10-minute slots | Last slot is 13:40 |
| Two periods | 10:00 to 12:00 and 17:00 to 19:00 | 24 slots, tokens continue across the gap |
| Partial closure | Closed 11:00 to 12:00 | No slots in that hour |
| Whole-day closure | Closed all day | No slots |

**Reserved slots**

| Case | Input | Expected |
|---|---|---|
| Three of 21 | 21 slots, 3 reserved | Positions 3, 10 and 17 (counting from 0) |
| None | 0 reserved | No slot is reserved |
| More than slots | 3 slots, 5 reserved | None reserved |
| Release, in time | Reserved slot at 12:00, now 11:00 the same day | Released |
| Release, too early | Same slot, now 10:59 | Not released |
| Future day | Same slot tomorrow | Not released |

**Capacity**

| Case | Input | Expected |
|---|---|---|
| Limit below slots | 21 slots, 3 reserved, limit 15 | Bookable 15 |
| Limit above slots | 21 slots, 3 reserved, limit 30 | Bookable 18 |
| Limit zero | Limit 0 | Bookable 0, no open slots |
| Lowered below bookings | 18 booked, override 10 | Remaining 0, bookings untouched |
| What counts | 5 booked, 2 cancelled, 1 emergency | Count is 5 |
| Old slot length | Booking at 10:00 for 20 minutes, slots now 10 minutes | 10:00 and 10:10 are both unavailable |

**Estimate**

| Case | Setup | Expected |
|---|---|---|
| Future day | Booking tomorrow at 11:00 | Estimate 11:00, range 10:50 to 11:10 |
| On time | Now 10:00, booking at 10:40, four patients ahead | 10:40 |
| Doctor late | Now 10:30, nobody done, booking at 10:20 with two ahead | 10:50 |
| Emergency added | One emergency waiting, then the booking is next | One slot length later than without it |
| Late patient skipped | A late patient ahead in slot order | Not counted |
| Catch-up | Running 10 minutes behind, with an empty reserved slot ahead | Back on slot time after the gap |
| Range never in the past | Estimate is now | Range starts at now, rounded up to 5 minutes |

**Queue transitions**

| From | Action | Expected |
|---|---|---|
| `booked` | done, late, no-show | Allowed |
| `late` | done, no-show | Allowed |
| `done` | late | Refused |
| `cancelled_by_patient` | done | Refused |
| Emergency, `booked` | late | Refused. Done only. |

## 6. Integration testing guide

### 6.1 Scope

Services in `src/services`, run against the test database with the fake messaging provider. Files live in `tests/integration`.

### 6.2 What to prove

| Area | Tests |
|---|---|
| Transactions | A failure partway through leaves nothing behind |
| Locks | Parallel requests cannot break the guarantees |
| Side effects | The right rows appear in `queue_events`, `consent_records` and `messages` |
| Ownership | Every doctor service refuses another doctor's records |
| Messaging | Failures, retries and skips behave as BE Section 10.11 defines |

### 6.3 Concurrency tests

These protect the product's core promise and are **mandatory** (BE Section 15.4).

| Test | Setup | Assert |
|---|---|---|
| One slot | 20 parallel `createBooking` calls for the same slot, different phones | Exactly 1 succeeds, 19 fail with `slot_taken`, 1 row in `bookings` |
| Last place | Limit leaves 1 place. 20 parallel calls for 20 different open slots. | Exactly 1 succeeds, 19 fail with `day_full` |
| Retry | The same `requestKey` sent 5 times in parallel | 1 booking, all 5 calls return it |
| Opposite reschedules | Booking A moves from day 1 to day 2 while B moves from day 2 to day 1 | Both finish, no deadlock |
| Limit change race | Quick adjust lowers the limit while bookings arrive | Final count never exceeds the final limit |
| Overlapping jobs | `processDueMessages` run twice at once | Each message sent once |

Example shape:

```ts
it("allows exactly one booking per slot (FR-MODEL-03)", async () => {
  // arrange: makeDoctor + makeSchedule
  // act: Promise.allSettled of 20 createBooking calls for the same slot
  // assert: 1 fulfilled, 19 rejected with code "slot_taken", 1 row in bookings
});
```

### 6.4 Other key integration cases

| Service | Cases |
|---|---|
| `createBooking` | Phone limit, outside the window, unapproved doctor, consent row written, confirmation message row written |
| `rescheduleBooking` | Same day, other day, into a full day, after the slot started, token unchanged, new reminder key |
| `cancelBooking` | Frees the slot, repeat call is harmless, pending reminder is not sent |
| `markVisit`, `undoMark` | Each transition, undo affects only that booking, undo after the window is refused |
| `addEmergency` | Does not change the count, shifts estimates |
| `createClosure` | Cancels the right bookings, count mismatch returns `closure_count_changed`, one message per patient |
| `saveSchedule` | Existing bookings untouched, capacity preview correct |
| `runScheduledJobs` | Reminder window, no reminder under 60 minutes' notice, anonymization after 12 months |
| `ensureUser` | Two simultaneous first sign-ins create one set of rows |

## 7. API testing guide

### 7.1 Scope

Every route in API.md Sections 5 to 9: input validation, access level, status codes and the response shape. Tests call the route handlers directly from Vitest. For manual checks use `curl`.

### 7.2 What every endpoint is tested for

| Check | Expected |
|---|---|
| Happy path | The status code and shape in API.md |
| Each invalid field | `400 invalid_input` with that field in `fields` |
| Unknown body field | `400 invalid_input` |
| No session on a doctor or admin endpoint | `401 not_signed_in` |
| Doctor session on an admin endpoint | `403 not_allowed` |
| Another doctor's record | `404`, never `403` |
| State-changing request from another origin | `403 not_allowed` |
| Over the rate limit | `429 rate_limited` with `Retry-After` |
| Every response | `Cache-Control: no-store` and an `X-Request-Id` header |
| Public and token responses | No phone number anywhere in the body |
| Error responses | The standard shape (API.md 2.4), no stack trace or database text |

### 7.3 Example requests and expected responses

**Create a booking**

```bash
curl -i -X POST http://localhost:3000/api/v1/doctors/demo0001/bookings \
  -H "Content-Type: application/json" \
  -d '{"date":"2026-12-03","slotTime":"10:40","name":"Test Patient",
       "phone":"9000000001","language":"en","consentAccepted":true,
       "requestKey":"3f0e8a52-6f0b-4c0e-9c56-2f1f0a4d9b11"}'
```

Expected: `201`, a body with `booking.token` (32 characters), `status` of `booked`, an `estimate` with `from` and `to`, and no phone number.

**The same request again**

Expected: `200` with the same `booking.token`.

**The same slot with a new request key and phone**

Expected:

```json
{
  "error": {
    "code": "slot_taken",
    "message": "That time was just taken. Pick another time.",
    "fields": null,
    "requestId": "req_..."
  }
}
```

with status `409`.

**An invalid phone**

Expected: `400`, `code` of `invalid_input`, and `fields` containing `"phone": "invalid_phone"`.

**A doctor endpoint with no session**

```bash
curl -i http://localhost:3000/api/v1/doctor/queue
```

Expected: `401`, `code` of `not_signed_in`.

**The job endpoint with no secret**

```bash
curl -i -X POST http://localhost:3000/api/jobs/run
```

Expected: `401`.

## 8. End-to-end testing guide

### 8.1 Scope and projects

End-to-end tests prove the journeys in PRD Section 7 work in a real browser. Keep them few and stable.

| Playwright project | Emulates | Used for |
|---|---|---|
| Phone, Chromium | A mid-range Android phone, 360 wide | All patient flows, doctor flows |
| Phone, WebKit | An iPhone | Patient flows |
| Desktop, Chromium | 1280 wide | Doctor and admin flows |

Language: every patient journey runs in **English and Urdu**. Hindi is covered by the message-key check and manual review.

### 8.2 Key flows

| ID | Flow | PRD journey | PLAN task | Runs on |
|---|---|---|---|---|
| E2E-01 | Scan to confirmed booking, ticket shown | J1 | T-23 | Every pull request |
| E2E-02 | Fully booked today, pick the next open day | J1 | T-23 | Nightly |
| E2E-03 | Status page updates after the doctor marks a visit | J2, J5 | T-23, T-49 | Every pull request |
| E2E-04 | Reschedule, old slot reappears | J3 | T-23 | Nightly |
| E2E-05 | Cancel, ticket shows final state | J3 | T-23 | Nightly |
| E2E-06 | Doctor signs in and marks done, late, no-show, undo | J5 | T-49 | Every pull request |
| E2E-07 | Add emergency, appears at the top | J7 | T-49 | Nightly |
| E2E-08 | Quick adjust closes open slots on the booking page | J6 | T-49 | Nightly |
| E2E-09 | Close hours, confirm count, patient sees cancelled | J6 | T-49 | Nightly |
| E2E-10 | Onboard, admin approves, booking page goes live | J4 | T-59 | Nightly |
| E2E-11 | Unknown doctor code and unknown booking link | | T-18 | Nightly |
| E2E-12 | Language switch to Urdu, layout right to left | | T-23 | Every pull request |

### 8.3 Rules

- Find elements by role and visible name, the way a user or screen reader would. Not by styling classes.
- Never wait for a fixed time. Wait for the thing you expect to appear.
- Each test creates or resets what it needs. Tests can run in any order.
- Do not assert exact times. Assert that a time range is shown and that it changed after an action.
- A test that fails sometimes is a bug in the test or the app. It is fixed, never retried into passing (AGENTS.md Section 11).
- On failure, keep the trace, screenshot and video as CI artifacts.

## 9. UI and UX testing checklist

### 9.1 Browsers and devices

| Target | Priority | How |
|---|---|---|
| Chrome on a low-cost Android phone | Highest | Real device (PLAN T-74) |
| Safari on iPhone | High | Real device |
| WhatsApp's in-app browser, Android and iPhone | High | Real device: open a booking link from a WhatsApp message |
| Camera and QR scanner in-app browsers | High | Real device: scan a printed QR with two scanner apps |
| Samsung Internet | Medium | Real device if available |
| Chrome, Edge, Firefox, Safari on desktop | Medium | Doctor and admin screens only |

### 9.2 Responsive

Check every screen at these widths:

| Width | Represents |
|---|---|
| 320 | Smallest supported phone |
| 360 | Design baseline |
| 412 | Large phone |
| 768 | Tablet |
| 1280 | Desktop |

- [ ] Nothing scrolls sideways except the day tabs
- [ ] On P-1 at 360 by 640, the doctor header, safety notice and first row of slots are visible without scrolling
- [ ] Primary actions sit at the bottom and stay above the on-screen keyboard
- [ ] Bottom navigation becomes a rail from 960 wide
- [ ] Bottom sheets become centered dialogs on desktop
- [ ] Landscape still works

### 9.3 Visual consistency (DESIGN.md)

- [ ] Yellow appears only on the turn ticket and token badges
- [ ] Blue appears only on things that can be tapped, and on selected states
- [ ] Red appears only for emergencies, errors and destructive actions
- [ ] Lists are rows with hairlines, not cards
- [ ] No all-caps text, no truncated text
- [ ] Every screen has loading, empty and error states (PRD Section 14)

### 9.4 Languages and direction

- [ ] Every screen in English, Hindi and Urdu, with no missing text and no cut-off labels
- [ ] In Urdu the layout mirrors, including back arrows and the navigation rail
- [ ] Times, phone numbers and token numbers read left to right in Urdu
- [ ] Western digits in all languages
- [ ] Only the selected language's fonts are downloaded
- [ ] Hindi and Urdu wording checked by native speakers (AGENTS.md AG-5)

### 9.5 Accessibility (WCAG 2.2 AA, DESIGN.md Section 12)

Automated, on every screen:

- [ ] The accessibility checker reports no violations

Manual, before launch (PLAN T-71):

- [ ] Every doctor screen usable with a keyboard alone, with a visible focus ring
- [ ] A full booking completed with a screen reader on Android and on iPhone
- [ ] The estimate change is announced once, as a sentence
- [ ] Form errors are announced and focus moves to the first error
- [ ] Sheets and dialogs trap focus and return it on close
- [ ] Layout holds with text enlarged to 200%
- [ ] All touch targets are at least 48 by 48
- [ ] No status is shown by color alone
- [ ] Motion is removed when the device asks for reduced motion
- [ ] The page language and direction are announced correctly in each language

## 10. Performance testing

### 10.1 Targets

| Measure | Target | Source |
|---|---|---|
| Booking page usable on throttled 3G, low-cost phone | Within 3 seconds | NFR-01 |
| JavaScript on first load of patient pages, compressed | Under 100 KB | ARCH 4.2 |
| Slot list and booking confirmation on 4G | Within 1 second | NFR-02 |
| Status poll, server time, 95th percentile | Under 300 ms | **[TD-4]** |
| Create booking, server time, 95th percentile | Under 500 ms | **[TD-4]** |
| Queue load, server time, 95th percentile | Under 400 ms | **[TD-4]** |
| Queue change visible on the patient's page | Within 30 seconds | FR-TURN-04 |

### 10.2 Page performance

| Step | How |
|---|---|
| 1 | Open the booking page on a preview site in a browser with the network throttled to slow 3G and the processor slowed 4 times |
| 2 | Record the time until slots can be tapped |
| 3 | Run the browser's performance audit in mobile mode and record the results in the pull request |
| 4 | Repeat on a real low-cost Android phone on mobile data |

The bundle size check runs in CI on every change and fails the build over budget.

### 10.3 Load test

MVP load is small (ARCH NFR-12: about 50 doctors). The aim is to confirm headroom, not to find the limit.

| Scenario | Load | Pass when |
|---|---|---|
| Status polling | 300 open status pages, each polling every 20 seconds, for 10 minutes | Targets in 10.1 hold, no errors |
| Morning rush | 5 bookings per second across 20 doctors for 2 minutes | Targets hold, zero double bookings, limits respected |
| Queue use | 50 doctors marking a visit every 2 minutes while patients poll | Targets hold |

Rules:

- Run against a **preview deployment** built from a branch with the per-address rate limits raised. That branch is never merged.
- Never run against production.
- Messaging stays in `log` mode.
- Afterwards, count bookings per slot and per day in the database to confirm the guarantees held under load.

### 10.4 Query checks

Before launch, run `EXPLAIN ANALYZE` on the status poll, queue load and reminder queries against data sized for 50 doctors over 6 months. Each must use an index and avoid a full table scan (BE Section 4.2). Record the output in the pull request for PLAN T-72.

## 11. Security testing

### 11.1 Checks mapped to common risks

| Risk (OWASP Top 10 area) | What to test | How |
|---|---|---|
| Broken access control | One doctor cannot read or change another's data. Doctors cannot use admin endpoints. Booking tokens give access to one booking only. No endpoint accepts a doctor ID. | Automated API tests for every doctor and admin endpoint |
| Cryptographic failures | HTTPS only. Cookies are `HttpOnly`, `Secure`, `SameSite=Lax`. Tokens come from a cryptographic random source. | Header checks on staging, code review |
| Injection | SQL: all queries parameterized. Script: names like `<script>alert(1)</script>` are stored and shown as plain text. | Automated tests with hostile input, review for string-built SQL |
| Insecure design | Rate limits, per-phone limit, request keys, count confirmation on closures | Integration tests |
| Security misconfiguration | Security headers present. No framing. No CORS headers. Row Level Security on every table. No debug output in production. | Header check, the RLS test, staging review |
| Vulnerable components | No known high or critical vulnerabilities | `pnpm audit` in CI and nightly |
| Authentication failures | Code limits, same answer for known and unknown numbers, session refresh and revocation, safe `next` redirects | AUTHENTICATION.md Section 13 |
| Data integrity failures | Lockfile committed, pinned versions, webhook signatures verified | CI, webhook tests |
| Logging and monitoring failures | Errors reach monitoring. Logs contain no names, numbers, codes or tokens. | Trigger a test error on staging and read the report and logs |
| Server-side request forgery | The server never fetches a user-supplied URL. `mapUrl` is stored and linked only. | Code review |

### 11.2 Hostile input set

Use these in name, clinic text and free-text fields. Each must be stored and displayed as plain text, or refused by validation, and never executed.

| Input | Checks |
|---|---|
| `<script>alert(1)</script>` | Script injection |
| `'; DROP TABLE bookings; --` | SQL injection |
| `{{7*7}}` and `${7*7}` | Template injection |
| A 5,000-character name | Length limits |
| Text with line breaks and control characters | Sanitization, message templates |
| Urdu and Hindi names, names with apostrophes and hyphens | Valid input is not refused |
| `javascript:alert(1)` as a map link | URL validation |
| `https://evil.example/maps` as a map link | Host allowlist |

### 11.3 Other security checks

- [ ] Secret scanning is on, and a test commit containing a fake key is blocked
- [ ] No secret appears in the browser bundle (search the built files for each secret's name)
- [ ] The photo upload refuses a renamed non-image, an oversized file, and strips location data
- [ ] A webhook request with a bad signature is rejected before its body is read
- [ ] Booking tokens and doctor codes cannot be guessed in sequence
- [ ] Booking status and sign-in pages are marked not to be indexed
- [ ] An automated baseline scan of staging with a web security scanner finds no high-risk issues **[TD-5]**
- [ ] A fresh Reviewer session has reviewed the whole codebase against ARCH Section 16 and API.md Section 16 (PLAN T-73)

## 12. Database testing

| Area | Test | When |
|---|---|---|
| Constraints | Inserting a second active booking for one slot fails. An emergency with a slot fails. An online booking without a name fails. An unknown status fails. | CI |
| Row Level Security | Every table has it enabled (`tests/integration/rls.test.ts`) | CI |
| Fresh migration | All migrations apply to an empty database without error | CI, every run |
| Migration on existing data | New migrations apply to a database holding seed data from the previous release | CI |
| Backward compatibility | The currently released code passes its tests against the new schema | Review, for any migration that changes or removes something |
| No drift | The schema file and the migrations agree: generating a migration produces nothing new | CI |
| Data integrity | Every status change has a `queue_events` row. Every online booking has a consent record. No booking lacks a doctor. | Integration tests, plus a query run on staging before launch |
| Anonymization | After 12 months, name and phone are null on the booking and its messages, and counts are unchanged | Integration test with a fixed clock |
| Seed guard | The seed script refuses to run when `APP_ENV` is `staging` or `production` | CI |
| Backup and restore | Restore the latest staging backup into a new project and confirm the app runs against it | Manual, once before launch (PLAN T-81) and after any major schema change |
| Indexes | Hot queries use indexes (Section 10.4) | Before launch |

## 13. How to run tests locally

### 13.1 Once

```bash
supabase start
psql "postgresql://postgres:postgres@127.0.0.1:54322/postgres" \
  -c "CREATE DATABASE doctorqr_test"
cp .env.example .env.test        # then point both database URLs at doctorqr_test
pnpm exec playwright install
```

### 13.2 Every time

```bash
# Fast checks (seconds)
pnpm lint
pnpm typecheck
pnpm test:unit

# Database-backed tests (needs "supabase start")
pnpm test:integration

# End-to-end tests (starts the app itself)
pnpm test:e2e
```

### 13.3 Useful variations

```bash
pnpm test:unit -- estimate                 # one file or name pattern
pnpm test:unit -- --watch                  # rerun on change
pnpm test:integration -- booking           # one area
pnpm test:e2e -- --grep "E2E-01"           # one flow
pnpm test:e2e -- --project="Phone, Chromium"
pnpm test:e2e -- --ui                      # watch and debug in the Playwright interface
pnpm test:e2e -- --headed                  # see the browser
pnpm exec playwright show-report           # open the last report
pnpm test:coverage                         # unit and integration with a coverage report
pnpm audit                                 # dependency vulnerabilities
```

`test:coverage` is a new script to add alongside those in BE Section 2.2.

### 13.4 Before opening a pull request

```bash
pnpm lint && pnpm typecheck && pnpm test:unit && pnpm test:integration
```

Then run the end-to-end flows that touch what you changed.

## 14. Test scenarios by feature

Type: **U** unit, **I** integration, **A** API, **E** end to end, **M** manual. The complete checklist for each feature is in FEATURES.md.

### F-01 Slot and capacity engine

| ID | Scenario | Type |
|---|---|---|
| TC-01-01 | Slots are generated correctly for periods, personal time and closures | U |
| TC-01-02 | Reserved slots are spread evenly and released 60 minutes before | U |
| TC-01-03 | Bookable capacity is the lower of the limit and unreserved slots | U |
| TC-01-04 | A booking with an older slot length still blocks overlapping slots | U |
| TC-01-05 | Day state for a seeded doctor matches the expected open slots | I |

### F-02 QR booking page

| ID | Scenario | Type |
|---|---|---|
| TC-02-01 | Only bookable slots are returned | A |
| TC-02-02 | Fully booked today offers the next open day | A, E |
| TC-02-03 | Unknown or unapproved doctor shows the unavailable page | A, E |
| TC-02-04 | No patient data in any public response | A |
| TC-02-05 | First screen shows header, notice and slots at 360 by 640 | M |
| TC-02-06 | Page meets the 3G and bundle targets | M, CI |

### F-03 Quick booking

| ID | Scenario | Type |
|---|---|---|
| TC-03-01 | A valid booking is created with consent and a message row | I |
| TC-03-02 | 20 parallel requests for one slot give one booking | I |
| TC-03-03 | 20 parallel requests for the last place give one booking | I |
| TC-03-04 | A repeated request key returns the same booking | I, A |
| TC-03-05 | A third booking for one phone on one day is refused | I |
| TC-03-06 | Each invalid field is reported under that field | A, E |
| TC-03-07 | Scan to confirmed in three taps | E |

### F-04 Turn time and booking status

| ID | Scenario | Type |
|---|---|---|
| TC-04-01 | All estimate cases in Section 5.3 | U |
| TC-04-02 | Status response has an estimate when booked, none when final | A |
| TC-04-03 | The page updates within 30 seconds of a queue change | E |
| TC-04-04 | Polling pauses when hidden and stops on a final status | E |
| TC-04-05 | The reconnecting state appears and clears | E |
| TC-04-06 | The change is announced once by a screen reader | M |

### F-05 Reschedule and cancel

| ID | Scenario | Type |
|---|---|---|
| TC-05-01 | Reschedule within a day and across days keeps the token | I |
| TC-05-02 | Both actions are refused after the slot starts | I, A |
| TC-05-03 | The freed slot can be booked at once | I, E |
| TC-05-04 | Opposite reschedules do not deadlock | I |

### F-06 Unavailable and not-found pages

| ID | Scenario | Type |
|---|---|---|
| TC-06-01 | Each of the five cases shows its own message | E |
| TC-06-02 | No doctor or booking detail is shown | E |

### F-07 Doctor sign-in

| ID | Scenario | Type |
|---|---|---|
| TC-07-01 | First sign-in creates one set of account rows | I |
| TC-07-02 | Wrong and expired codes show the right messages | E |
| TC-07-03 | Protected pages redirect without a session | E |
| TC-07-04 | Session cookies carry the required flags | A |
| TC-07-05 | Unsafe `next` values are ignored | A |

Full list: AUTHENTICATION.md Section 13.

### F-08 Today's queue

| ID | Scenario | Type |
|---|---|---|
| TC-08-01 | Queue order: emergencies, next, waiting, late, seen | U, I |
| TC-08-02 | Allowed transitions work, others are refused | U, A |
| TC-08-03 | Undo restores only that booking, within the window | I |
| TC-08-04 | Another doctor's booking returns `404` | A |
| TC-08-05 | Mark done, late, no-show and undo from the screen | E |

### F-09 Emergency lane

| ID | Scenario | Type |
|---|---|---|
| TC-09-01 | An emergency does not change the booked count | I |
| TC-09-02 | Waiting estimates shift by one slot length | U, I |
| TC-09-03 | Added in two taps and shown at the top | E |

### F-10 Quick adjust

| ID | Scenario | Type |
|---|---|---|
| TC-10-01 | Lowering the limit closes open slots at once | I, E |
| TC-10-02 | A limit below current bookings keeps them | I |
| TC-10-03 | Clearing the override restores the weekday limit | I |

### F-11 Time off

| ID | Scenario | Type |
|---|---|---|
| TC-11-01 | Preview count equals the number cancelled | I |
| TC-11-02 | A booking made after preview triggers `closure_count_changed` | I |
| TC-11-03 | One message row per cancelled booking | I |
| TC-11-04 | Close hours from the screen and confirm the count | E |

### F-12 Onboarding and profile

| ID | Scenario | Type |
|---|---|---|
| TC-12-01 | Steps save and resume, and cannot be skipped | A, E |
| TC-12-02 | Submit with missing items names them | A |
| TC-12-03 | Photo upload refuses bad files and strips metadata | A |
| TC-12-04 | Onboarding finished on a phone in under 5 minutes | M |

### F-13 Schedule and limits

| ID | Scenario | Type |
|---|---|---|
| TC-13-01 | Overlapping periods and bad times are refused with field paths | A |
| TC-13-02 | Capacity preview matches the booking page | I |
| TC-13-03 | Existing bookings are untouched by a save | I |

### F-14 Doctor's QR code

| ID | Scenario | Type |
|---|---|---|
| TC-14-01 | The QR holds only the booking URL and never changes | I |
| TC-14-02 | A printed QR scans with two scanner apps | M |

### F-15 Admin approval

| ID | Scenario | Type |
|---|---|---|
| TC-15-01 | Approve opens the booking page, suspend closes it | I, E |
| TC-15-02 | A doctor session gets `403` on every admin endpoint | A |
| TC-15-03 | No admin response holds patient data | A |

### F-16 WhatsApp messages and reminders

| ID | Scenario | Type |
|---|---|---|
| TC-16-01 | A failed send does not fail the booking | I |
| TC-16-02 | Retry timing, and stop after 5 attempts | I |
| TC-16-03 | Reminder created once, and again after a reschedule | I |
| TC-16-04 | No reminder for a cancelled or short-notice booking | I |
| TC-16-05 | Webhook rejects a bad signature | A |
| TC-16-06 | Real confirmation, reminder and cancellation arrive on staging, in each language | M |

### F-17 Languages

| ID | Scenario | Type |
|---|---|---|
| TC-17-01 | Every message key exists in all three files | CI |
| TC-17-02 | Language choice persists and reaches the status page | E |
| TC-17-03 | Urdu layout mirrors, numbers stay left to right | E, M |
| TC-17-04 | Wording reviewed by native speakers | M |

### F-18 Privacy, terms and consent

| ID | Scenario | Type |
|---|---|---|
| TC-18-01 | Each booking has a consent record with the notice version | I |
| TC-18-02 | Both pages open without sign-in in three languages | E |
| TC-18-03 | No placeholder legal text at launch | M |

### F-19 Walk-in entry (if approved)

| ID | Scenario | Type |
|---|---|---|
| TC-19-01 | Takes the next open slot and counts toward the limit | I |
| TC-19-02 | Cannot double-book against a simultaneous online booking | I |

## 15. Bug reporting

### 15.1 Severity levels

| Level | Name | Meaning | Examples | Response | Agent report term |
|---|---|---|---|---|---|
| S1 | Critical | Data is wrong or exposed, or nobody can book | Double booking. One doctor sees another's patients. Booking page down. | Stop other work. Fix and release the same day. | Blocker |
| S2 | High | A main journey fails for some users, with no workaround | Cannot reschedule. Queue will not mark done. Urdu page unusable. | Fix before the next release | Blocker |
| S3 | Medium | Something works wrongly but there is a workaround | Wrong empty-state text. Reminder late by a few minutes. | Fix in the normal order | Should fix |
| S4 | Low | Cosmetic, or rare and harmless | Spacing off by a few pixels. Minor wording. | Fix when convenient | Minor |

Any bug that involves personal data being shown to the wrong person is **S1**, whatever its size.

### 15.2 Bug report template

```markdown
# Bug B-{number}: {short title}

**Severity**: S1 | S2 | S3 | S4
**Feature**: F-xx
**Environment**: local | preview | staging | production
**Found by**: person, agent role or test name
**Date**:

## What happened
One or two sentences.

## Steps to reproduce
1. ...
2. ...

## Expected
What should have happened, with the requirement ID if known.

## Actual
What happened instead.

## Evidence
Screenshot, request ID (X-Request-Id), error code, test output.
**No real names, phone numbers, codes or booking links.**

## Device and browser
Phone model, operating system, browser or in-app browser, language.

## How often
Always | sometimes (n of m tries) | once

## Notes
Anything else, such as when it started.
```

### 15.3 From report to fix

1. The report is filed as an issue.
2. The Debugger reproduces it and writes a debug report (AGENTS.md 6.5).
3. **A test that fails because of the bug is written first.**
4. The fix follows the normal pipeline: Tester, fresh-session Reviewer, owner merges.
5. For S1 and S2, the owner releases as soon as checks pass, outside clinic hours where possible.
6. If the same kind of bug appears twice, add a rule to AGENTS.md or a test to the mandatory list in BE Section 15.4.

## 16. Continuous testing in CI

### 16.1 What runs when

| Trigger | Jobs | Blocks merge |
|---|---|---|
| Every push to a pull request | Lint, type check, unit tests, integration tests, migration checks, message-key check, bundle size, dependency audit (high and critical) | Yes |
| Pull request, after the preview site is ready | Core end-to-end flows (E2E-01, 03, 06, 12) with accessibility checks | Yes |
| Merge to `main` | All of the above, then migrate and deploy staging, then staging smoke tests | Blocks the production release |
| Nightly | Full end-to-end set on all three projects, full dependency audit, coverage report | Raises an issue on failure |
| Production release | Owner approval, migrate, deploy, production smoke checks | |

### 16.2 Pipeline outline

Illustrative structure only. **Confirm action names and versions in current docs.**

```yaml
# .github/workflows/ci.yml (outline)
on: [pull_request]

jobs:
  static:
    steps: [checkout, setup node and pnpm, install, lint, typecheck]

  unit:
    steps: [checkout, setup, install, "pnpm test:unit"]

  integration:
    steps:
      - checkout, setup, install
      - start local Supabase services
      - create the test database, apply migrations
      - "pnpm test:integration"
      - check that generating a migration produces no changes

  bundle:
    steps: [checkout, setup, install, build, check patient page budget]

  e2e:
    needs: [static, unit, integration]
    steps:
      - wait for the preview site
      - "pnpm test:e2e" against the preview URL, core flows
      - upload traces and report on failure
```

### 16.3 Rules

- All jobs in the first two rows of 16.1 are **required checks** on `main`.
- CI uses the fake messaging provider and never holds a WhatsApp credential.
- CI never depends on an agent or an MCP server (MCP.md Section 14).
- A red check is fixed, not rerun until green. One rerun is allowed to rule out an infrastructure failure.
- CI results, not an agent's statement, are the record of whether tests passed (AGENTS.md 13.2).
- Keep the pull request pipeline under about 10 minutes, so it is never skipped.

## 17. Coverage goals and reporting

### 17.1 Goals

**[TD-6]**

| Area | Line coverage goal | And |
|---|---|---|
| `src/domain` | 95% | Every rule in BE Section 8.3 has at least one named test |
| `src/services` | 85% | Every service function has a success test and a failure test |
| `src/app/api` | 80% | Every endpoint has the checks in Section 7.2 |
| `src/lib`, `src/auth` | 80% | |
| Components and pages | No percentage goal | Covered by end-to-end and accessibility tests |

Coverage is a floor, not the aim. The real measures are:

- Every item in BE Section 15.4 has a passing test.
- Every acceptance criterion in a task brief has a test.
- Every fixed bug has a test.

### 17.2 Reporting

| Report | Where | When |
|---|---|---|
| Coverage summary | Printed by `pnpm test:coverage`, with an HTML report in `coverage/` (not committed) | On demand and nightly |
| Coverage in CI | A summary comment on the pull request. The build fails if `src/domain` falls below its goal. | Every pull request |
| End-to-end report | Playwright HTML report and traces as CI artifacts | Every run |
| Mandatory test audit | A table mapping each BE Section 15.4 item to its test | PLAN T-70 |
| Pre-launch reports | Accessibility, performance and security results | PLAN T-71 to T-73 |

## 18. Release test checklist

Before each production release:

- [ ] All required CI checks are green on `main`
- [ ] The full nightly end-to-end run was green
- [ ] Staging smoke tests passed after deploy
- [ ] Any migration was checked for backward compatibility
- [ ] For changes to messaging: a real message was received on staging
- [ ] For changes to patient screens: checked on a real Android phone and in the WhatsApp in-app browser
- [ ] For changes to text: all three languages checked
- [ ] No open S1 or S2 bugs
- [ ] The owner has approved the release (ARCH AD-3)
- [ ] After release: production smoke checks from Section 2.3

The first launch uses the fuller checklist in PLAN Section 10.

## 19. Known limitations and areas to monitor

| Area | Limitation | What to do |
|---|---|---|
| Real WhatsApp delivery | Cannot be tested automatically. Templates, delivery delays and provider errors are seen only on staging and production. | Manual check on staging for every messaging change. Watch failed messages daily during the pilot. |
| Time-dependent behavior | End-to-end tests do not assert exact times | Exact time logic is covered by unit tests with a fixed clock. Do not add a clock override to the app. |
| In-app browsers | WhatsApp and QR scanner browsers cannot be automated | Manual real-device testing before launch and for patient-screen changes |
| Real devices and networks | Emulation is not the same as a low-cost phone on mobile data | Test on at least one real low-cost Android phone |
| Language quality | Tests prove text exists, not that it reads well | Native-speaker review of Hindi and Urdu |
| Screen readers | Automated checks find only some problems | Manual pass before launch |
| Load | The load test confirms headroom for the pilot only | Repeat before any large growth in clinics |
| Row Level Security | The app connects with a role that passes it, so policies are not exercised by app tests | The RLS test confirms it is enabled. It is a backstop, not the main control. |
| Visual regressions | No screenshot comparison in MVP | Review preview sites by eye. Consider visual comparison later. |
| Doctors not marking visits in real time | Cannot be tested. It decides whether estimates are right in real use. | Measure during the pilot (PRD Section 16) |
| Two pilot measures | Scan-to-confirmed time and booking completion rate are not recorded (PLAN PL-1) | Measure by observation in clinics |
| Shared clinic devices | Staff use the doctor's login, so actions cannot be attributed to a person | Accepted for MVP (PRD A-2) |
| Clock differences | Estimates use the server's time, the patient's phone shows its own | Always show times from the server's response. Never calculate on the phone. |
| Third-party outages | Auth, database or WhatsApp being down is hard to rehearse | Integration tests simulate provider failure. Check the error pages by hand once on staging. |

## 20. Decisions requiring approval

| ID | Decision | Recommendation |
|---|---|---|
| TD-1 | The owner keeps one clearly named test profile in production for release smoke checks | Approve |
| TD-2 | Add two development packages: an accessibility checker for Playwright and a coverage reporter for Vitest | Approve |
| TD-3 | Use a standalone load-testing tool from a developer machine, against a preview deployment only | Approve |
| TD-4 | Server response-time targets in Section 10.1 | Approve as starting values |
| TD-5 | Run an automated web security scan against staging before launch | Approve |
| TD-6 | Coverage goals in Section 17.1 | Approve |

---

*End of TESTING.md. When a bug reaches a clinic, add its test first, then decide whether this guide needs a new rule.*