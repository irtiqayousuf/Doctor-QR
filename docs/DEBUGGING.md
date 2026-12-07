# DEBUGGING.md: Doctor QR

| | |
|---|---|
| Product | Doctor QR (working name) |
| Document | Debugging and troubleshooting guide |
| Depends on | PRD.md, DESIGN.md, ARCHITECTURE.md, BACKEND.md, API.md, AGENTS.md, PLAN.md, SETUP.md, FEATURES.md, AUTHENTICATION.md, MCP.md, TESTING.md (all v0.1) |
| Version | 0.1 (draft) |
| Date | 2 December 2026 |

**How to read this document**

- "ARCH" is ARCHITECTURE.md and "BE" is BACKEND.md.
- DATABASE.md and INTEGRATIONS.md did not exist when this was written. Tables are in BE Section 3. Integration details are in ARCH Section 12 and SETUP.md Section 11.
- Setup problems on a new machine are in SETUP.md Section 13. Sign-in problems are also in AUTHENTICATION.md Section 15, and MCP problems in MCP.md Section 13. This guide repeats the most common ones and adds how to investigate.
- Provider error codes and dashboard names change. Where this guide quotes one, **confirm it in the provider's current documentation**.

**Three rules before anything else**

1. **Never debug with real personal data.** No patient names, phone numbers, codes or booking links in notes, screenshots, issues or agent prompts.
2. **Agents never touch production** (AGENTS.md 9.1). Production is investigated by the owner, using the request ID, error monitoring and read-only queries.
3. **Never fix by removing a check.** No loosened constraint, skipped test or swallowed error (AGENTS.md rule 7).

---

## 1. The troubleshooting flow

```mermaid
flowchart TD
    A["1. IDENTIFY<br/>What exactly is wrong?<br/>Who, where, when, how often?"] --> B["Get the evidence:<br/>request ID, error code,<br/>steps, device, language"]
    B --> C["2. ISOLATE<br/>Reproduce locally<br/>with seed data"]
    C --> D{"Reproduced?"}
    D -- No --> E["Compare environments:<br/>data, variables, version,<br/>time of day"]
    E --> C
    D -- Yes --> F["Narrow the layer:<br/>browser, route, service,<br/>domain, database, provider"]
    F --> G["Find the root cause.<br/>Explain WHY it happens."]
    G --> H["3. FIX<br/>Write a test that fails<br/>because of the bug"]
    H --> I["Make the smallest change<br/>that fixes the cause"]
    I --> J["4. VERIFY<br/>New test passes,<br/>all checks green,<br/>original steps now work"]
    J --> K["What else could the<br/>cause affect?<br/>Does a document or rule<br/>need updating?"]
```

### 1.1 Identify: the first questions

| Question | Why it matters |
|---|---|
| What did the person expect, and what happened instead? | Separates a bug from a misunderstanding |
| Which screen and which action? | Points to the feature (Section 15) |
| Is there an error message or code? | Section 5 maps codes to causes |
| What is the `X-Request-Id`? | Finds the exact log line and error report |
| Which environment? | Section 4 |
| Device, browser or in-app browser, language? | Many problems are specific to one |
| Always, sometimes, or once? | "Sometimes" suggests timing, concurrency or data |
| What time did it happen? | Time-of-day and date-boundary problems are common in this product |
| Did anything change recently? | A release, a schedule change, a setting |

### 1.2 Isolate: find the layer

Work from the outside in. Stop at the first layer that misbehaves.

| Layer | Check | If wrong, look in |
|---|---|---|
| Browser | Is the request sent? What came back? | Section 6 |
| Route | Did validation or access fail? | Section 5, `src/app/api` |
| Service | Does the service return the wrong result for these inputs? | `src/services`, integration test |
| Domain | Does the pure function return the wrong result for this `now`? | `src/domain`, unit test |
| Database | Is the stored data what you expect? | Section 8 |
| Provider | Did the outside service fail or answer differently? | Section 10 |

**The fastest isolation technique in this project**: take the doctor's schedule, the day's bookings and the exact time, and call the domain function in a unit test with that `now`. Most slot, capacity and estimate problems are found this way in minutes.

### 1.3 Fix and verify

1. Write the failing test first.
2. Fix the cause, not the symptom.
3. Run `pnpm lint && pnpm typecheck && pnpm test:unit && pnpm test:integration`.
4. Repeat the original steps.
5. Write the debug report (AGENTS.md Section 6.5).
6. If the bug was reported from a clinic, file it with the template in TESTING.md Section 15.2.

## 2. Debugging tools and techniques

| Tool | Use it for | How |
|---|---|---|
| Browser developer tools, Network tab | Request and response of every API call. The `X-Request-Id` header. | Filter by `api/v1` |
| Browser developer tools, Console | Browser-side errors, hydration warnings | |
| Browser developer tools, Application tab | Cookies: session cookies and the language cookie | |
| Device emulation and throttling | Phone sizes, slow 3G, slow processor | Device toolbar |
| Remote debugging of a real phone | Problems that only occur on a real device | Chrome's remote devices page for Android, Safari's Develop menu for iPhone |
| `curl` | Calling an endpoint without the browser | `curl -i` to see status and headers |
| Terminal running `pnpm dev` | Server logs, logged WhatsApp messages and sign-in codes | |
| Supabase Studio | Browsing and querying the local database | `http://127.0.0.1:54323` |
| `psql` | Running queries and `EXPLAIN ANALYZE` | Section 8 |
| Local Supabase logs | Auth, database and storage service logs | `docker logs <container>`, or the CLI's log command. Names from `docker ps`. |
| Vitest | Reproducing a rule or service problem with a fixed clock | `pnpm test:unit -- --watch <name>` |
| VS Code debugger | Stepping through server code | Run `pnpm dev` from a JavaScript Debug Terminal and set breakpoints |
| Playwright UI and traces | Stepping through a failed end-to-end test | `pnpm test:e2e -- --ui`, or open a trace with `pnpm exec playwright show-trace <file>` |
| Sentry | Unexpected errors on staging and production | Section 16 |
| Hosting dashboard | Build logs, runtime logs, deployment history | Section 3.5 |
| MCP Inspector | Testing an MCP server without the agent | MCP.md Section 11.5 |

### 2.1 Techniques that work well here

| Technique | When |
|---|---|
| **Fix the clock** | Any problem involving slots, release of reserved slots, estimates, reminders or cutoffs. Pass a chosen `now`. |
| **Reproduce with a factory** | Build the smallest schedule and bookings that show the problem (TESTING.md 4.3) |
| **Follow the request ID** | From the browser's response header, to the log line, to the Sentry event |
| **Read `queue_events`** | To learn what happened to a booking and in what order |
| **Bisect** | Something worked last week: use `git bisect` with a failing test as the check |
| **Compare environments** | Works locally but not on staging: compare variables, data and versions, not code |
| **Halve the problem** | Remove half of the inputs or steps. Does it still fail? |

## 3. Reading logs

### 3.1 Application logs

One JSON line per request, written by the route wrapper (BE Section 11.2).

```json
{"level":"info","requestId":"req_8f3a1c","route":"POST /api/v1/doctors/:doctorCode/bookings","actor":"public","doctorId":"0b6f4a0e-2f8e-4a53-9d0b-5c1d1a2e7f10","status":409,"code":"slot_taken","durationMs":84}
```

| Field | Meaning | How to use it |
|---|---|---|
| `level` | `info` for expected results, including 4xx. `error` for unexpected failures. | Filter on `error` first |
| `requestId` | Unique per request. Same as the `X-Request-Id` response header. | Search logs and Sentry by this |
| `route` | Method and path **pattern**. Tokens and IDs are never shown. | Identifies the endpoint |
| `actor` | `public`, `token`, `doctor`, `admin`, `hook`, `job` | Tells you which access path was used |
| `doctorId` | Internal ID, when known | Groups requests for one clinic |
| `status`, `code` | HTTP status and the error code from API.md Section 14 | Section 5 |
| `durationMs` | Server time | Section 13 |

**What you will never find in logs**: patient names, phone numbers, sign-in codes, booking tokens, request bodies. If you need to know which booking was involved, find it through the request ID and time in the database.

### 3.2 Reading patterns

| Pattern in the logs | Likely meaning |
|---|---|
| Many `slot_taken` for one doctor in a minute | A busy moment. Normal. Check there is only one success per slot. |
| Many `rate_limited` from `public` | Abuse, or many patients behind one clinic network. Review limits (API.md Section 12). |
| `not_allowed` on every doctor save | The origin check is failing. `APP_URL` does not match the address in use. |
| A burst of `service_unavailable` | Database unreachable or out of connections (Section 8.2) |
| `internal_error` | Always investigate. There is a matching Sentry event. |
| `durationMs` rising through the day for status polls | Day-state queries slowing, or connection pressure (Section 13) |

### 3.3 Job logs

One summary line per run of `/api/jobs/run`:

```json
{"level":"info","requestId":"req_a71e02","route":"POST /api/jobs/run","actor":"job","status":200,"remindersCreated":4,"messagesSent":6,"messagesFailed":0,"bookingsAnonymized":0,"durationMs":912}
```

| Sign | Meaning |
|---|---|
| No lines for more than 10 minutes | The scheduler is not calling, or is rejected. Look for `401` lines with actor `job`. |
| `messagesFailed` above zero on every run | A provider or template problem (Section 10.1) |
| `messagesSent` always 50 | The batch is full each run and a backlog is growing |

### 3.4 Database logs and errors

| Message | Meaning | See |
|---|---|---|
| `duplicate key value violates unique constraint "bookings_one_per_slot"` | Two bookings reached the same slot. The backstop worked. The service should have returned `slot_taken`. | 8.4 |
| `new row for relation "bookings" violates check constraint` | The code tried to store an invalid combination | 8.4 |
| `cannot execute UPDATE in a read-only transaction` | A write through the read-only agent role. Expected. | MCP.md 9.3 |
| `relation "..." does not exist` | Migrations not applied | 8.3 |
| `remaining connection slots are reserved` or `too many clients` | Out of connections | 8.2 |
| `deadlock detected` | Two transactions locked rows in opposite orders | 8.5 |
| `canceling statement due to statement timeout` | A slow query or a long lock wait | 13 |

### 3.5 Hosting and provider logs

| Source | Contains | Use for |
|---|---|---|
| Hosting build logs | Install, type check, build output | Failed deployments |
| Hosting runtime logs | The application log lines above, plus crashes and timeouts | Staging and production behavior |
| Auth service logs | Sign-in attempts, hook calls, rate limits | Sign-in problems |
| Database dashboard | Connections, slow queries, storage | Performance |
| Scheduler run history | Each call to the job endpoint and its response status | Missing reminders |
| WhatsApp provider dashboard | Template status, quality rating, message insights | Delivery problems |
| `messages` table | Every message's status, attempts and `last_error` | The first place to look for any message problem |

## 4. Environment-specific debugging

| | Local | Preview | Staging | Production |
|---|---|---|---|---|
| Who may debug | Developer, agents | Developer, agents | Developer, owner. Agents read errors and logs only (MCP.md). | **Owner only** |
| Data | Seed | Staging data | Staging data | Real |
| Can you change data freely | Yes | Carefully, shared | Carefully | **No** |
| Debugger and breakpoints | Yes | No | No | No |
| Main evidence | Terminal, Studio, tests | Hosting logs, browser | Hosting logs, Sentry, `messages` table | Request ID, Sentry, hosting logs |
| Messages | Printed | Printed | Real, to allowlisted numbers | Real |
| Reset | `pnpm db:reset` | Not applicable | Wipe when needed | Never |

### 4.1 "It works locally but not on staging"

Check in this order:

| Check | How |
|---|---|
| Variables | Compare the hosting dashboard with SETUP.md Section 12.2. `APP_URL` and `MESSAGING_MODE` are the usual suspects. |
| Migrations | Was the migration applied to staging? Check the pipeline's migration step. |
| Data | Staging has no seed doctor unless you created one. Is the doctor approved? |
| Connection string | `DATABASE_URL` must be the pooled one |
| Region and time | The server runs in UTC. A bug that appears only on the server is often a time conversion that skipped `src/lib/clock.ts`. |
| Provider configuration | Hook address, webhook address, scheduler: each must point to this environment with this environment's secret |
| Version | Is the deployment the commit you think it is? |

### 4.2 Debugging production

1. **Collect**: the request ID if available, the time, the screen, the doctor's code (not a patient's details).
2. **Look**: Sentry for the event, then hosting logs for that request ID.
3. **Reproduce elsewhere**: recreate the situation locally with factories and a fixed clock. Never experiment on production.
4. **Read, do not write**: if the database must be inspected, the owner runs a read-only query. Any data correction is written down, reviewed, and run once.
5. **Decide**: roll back (ARCH 18.2) if the release caused it and the impact is S1 or S2 (TESTING.md 15.1). Otherwise fix forward.
6. **Release** outside clinic hours where possible.

**A patient's data is never copied out of production**, into an issue, a chat, a test or an agent session.

## 5. Error code reference

Every API error has a `code` (API.md Section 14). Find the code, then follow the steps.

| Code | HTTP | Usual cause | Steps |
|---|---|---|---|
| `invalid_input` | 400 | A field failed validation, or an unknown field was sent | 1. Read `fields` in the response. 2. Compare the request body with API.md. 3. If the page sent it, the form and the shared schema disagree: both must use `src/lib/schemas.ts`. |
| `invalid_date` | 400 | Date outside today to today plus 6 | 1. Check the date sent. 2. If "today" is wrong near midnight, the date was computed in UTC, not IST. |
| `not_signed_in` | 401 | No session, or it expired and could not refresh | AUTHENTICATION.md Section 15. Check cookies exist and middleware covers the path. |
| `not_allowed` | 403 | Wrong role, or the origin check failed | 1. Is the role correct in `app_users`? 2. Does `APP_URL` exactly match the browser address, including port? 3. Is the request JSON? |
| `doctor_unavailable` | 404 | Unknown code, or `approval_status` is not `approved` | Check the code and the status in `doctors` |
| `booking_not_found` | 404 | Unknown token, or a booking that belongs to another doctor | 1. Is the token 32 characters and complete? Links are sometimes cut when copied. 2. For doctor endpoints: is it this doctor's booking? |
| `not_found` | 404 | Unknown closure or doctor ID | Refresh the list. It may have been deleted. |
| `slot_taken` | 409 | The slot is no longer open | Normal under load. If it happens for a slot that looks open, see Section 15, F-01. |
| `day_full` | 409 | Daily limit reached | Check `doctor_days.limit_override` and the weekday limit against the count of bookings that count |
| `phone_limit_reached` | 409 | The phone has 2 active bookings that day with this doctor | Check for earlier bookings in different phone formats: normalization must produce one format |
| `past_cutoff` | 409 | The slot has started, or the booking is final | Check the booking's date, slot time and status against the current IST time |
| `invalid_transition` | 409 | The status change is not allowed, or undo is too late | Read the booking's current status and its latest `queue_events` row |
| `closure_count_changed` | 409 | A booking was made or cancelled between preview and confirm | Expected. The dialog should show again with the new count. |
| `file_too_large`, `unsupported_file_type` | 413, 415 | Photo over 5 MB, or not a real JPEG, PNG or WebP | Check the file itself, not its name |
| `rate_limited` | 429 | Too many attempts | Wait for `Retry-After`. Locally, `pnpm db:reset` clears counters. If real users hit this, review API.md Section 12. |
| `internal_error` | 500 | An unexpected failure | Take the `requestId`. Find the Sentry event and the stack trace. |
| `service_unavailable` | 503 | Database or provider unreachable | Section 8.2 |

## 6. Frontend issues

| Symptom | Likely cause | Steps |
|---|---|---|
| Hydration warning in the console, or text flickers after load | A value differs between server and browser, usually a time or date formatted with the device's time zone | Format all times with the fixed clinic time zone, on the server or with an explicit time zone. Never use the device's default. |
| Times are 5 hours 30 minutes off | A time was formatted as UTC, or converted twice | Trace the value from the API response. All conversions go through `src/lib/clock.ts`. |
| The turn ticket never updates | Polling stopped, or the status is final | Network tab: is `GET /bookings/{token}` repeating every 20 seconds? Is the tab considered hidden? Did a request fail and the retry delay grow? |
| The ticket updates only after a manual refresh | The polling hook's interval is not restarted after the tab becomes visible | Check `src/components/hooks/use-polling.ts` |
| "Moved 15 minutes later" shows when nothing moved | The previous estimate is not stored, or is compared with a different field | Compare `estimate.from` with the last response only |
| A slot shows but booking it fails with `slot_taken` | The list is stale: loaded minutes ago | Expected. The page must reload slots and create a new `requestKey`. |
| The same booking is created twice | A new `requestKey` is generated on every submit | The key must be created once when the form mounts |
| Double tap submits twice | The button is not disabled while submitting | Disable on submit. The request key still protects against duplicates. |
| Urdu layout looks wrong | Left and right were used instead of start and end, or the page direction is not set | Inspect the element. Search the component for physical direction classes. |
| Numbers appear reversed in Urdu | Times or phone numbers are not isolated as left to right | Wrap them as left-to-right spans (DESIGN.md 12.1) |
| Hindi or Urdu shows the message key | The key is missing in that file | Run the message-key check. Add the key. |
| Text is cut off on small phones | A fixed height or a no-wrap rule | Components must grow with their text |
| Fonts flash or text is invisible | Font loading is blocking | Text must show in the system font first (DESIGN.md 3.2) |
| The sticky button is hidden by the keyboard | Viewport units that ignore the keyboard | Test on a real phone. Use the dynamic viewport height. |
| The language resets on every visit in WhatsApp's browser | The in-app browser restricts or clears cookies | Fall back to the device language each time. Do not treat a missing cookie as an error. |
| A bottom sheet cannot be closed with the keyboard | Focus is not trapped or returned | Use the shared sheet component. Do not build a new one. |
| The patient page is over the JavaScript budget | A server component became a browser component, or a large library was imported in browser code | Read the build's bundle report. Move logic back to the server. |
| The page works on desktop but not on a low-cost phone | A browser feature the phone lacks, or memory pressure | Remote-debug the real device and read its console |

## 7. Backend issues

| Symptom | Likely cause | Steps |
|---|---|---|
| The app stops at start naming a variable | Missing or malformed environment variable | Compare with `.env.example`. `src/lib/env.ts` names the variable. |
| `internal_error` with "Cannot read properties of undefined" in Sentry | An unexpected null: an anonymized booking, an emergency with no name, a doctor with no clinic yet | Check which record. Handle the null where the data is shaped, not by hiding the error. |
| A route returns HTML instead of JSON | The path is wrong and the not-found page was served, or middleware redirected to sign-in | Check the path against API.md. For doctor endpoints, check the session. |
| A route returns the wrong shape | The route was changed without updating API.md, or the reverse | API.md is the contract. Fix whichever is wrong, in the same change. |
| The service works in a test but not through the route | Validation transforms the input (for example phone normalization) differently from the test | Log the validated input locally and compare |
| A layer-rule lint error | A query outside `src/db/queries`, or a backend import in browser code | Move the code. Do not disable the rule. |
| "Module not found" for `src/lib/env.ts` in the browser build | Server-only code was imported from a browser component | Find the import chain. Pass data as props instead. |
| A message is sent before the booking is saved | Sending happens inside the transaction | Sending must come after commit (BE 8.1) |
| The booking exists but there is no row in `messages` | `enqueueMessage` was not called inside the transaction, or the dedupe key matched an old row | Check `dedupe_key` for that booking |
| A serverless function times out | A slow provider call is awaited before responding, or a lock wait | Messaging must not block the response. See Section 8.5 for locks. |
| Works for the first request after deploy, then fails | Something was stored in module memory, which is not shared or lasting in serverless | Keep state in the database |
| Counters or limits behave inconsistently | Rate limit state kept in memory | It must be in the `rate_limits` table (ARCH 11.4) |

## 8. Database debugging

### 8.1 Connecting

```bash
# Local
psql "postgresql://postgres:postgres@127.0.0.1:54322/postgres"

# Or open Supabase Studio
# http://127.0.0.1:54323
```

Useful `psql` commands: `\dt` lists tables, `\d bookings` describes one, `\x` toggles wide display.

### 8.2 Connection problems

| Symptom | Cause | Fix |
|---|---|---|
| Connection refused locally | Services stopped | `supabase start` |
| `too many clients` or `remaining connection slots are reserved` | The app uses the direct URL, or each function opens too many connections | `DATABASE_URL` must be the **pooled** string. Keep the pool small per function instance. |
| Connections time out on staging or production | Wrong host or port, or the project is paused | Check the URL. Check the plan does not pause (ARCH V-3). |
| "prepared statement does not exist" | The pooler's transaction mode does not keep prepared statements | Turn off prepared statements in the driver settings for the pooled connection. **Confirm in current docs.** |
| Migrations hang | They are running through the pooler | Migrations use `DATABASE_URL_DIRECT` |

See who is connected:

```sql
SELECT state, count(*) FROM pg_stat_activity GROUP BY state;
```

### 8.3 Migration problems

| Symptom | Cause | Fix |
|---|---|---|
| `relation does not exist` | Migrations not applied | `pnpm db:migrate` |
| A migration fails locally | The local database is in a mixed state | `pnpm db:reset`. Never patch tables by hand. |
| `pnpm db:generate` produces an unexpected drop or rename | The schema file changed in a way the tool reads as a drop and add | Read the SQL. Rewrite as add, copy, remove across releases (ARCH 9.3). |
| CI reports schema drift | The schema file was changed without generating a migration, or a migration was edited | Generate the missing migration. Never edit a merged one. |
| A migration works locally but fails on staging | Staging has data that breaks a new constraint | Find the offending rows with a query. Write a migration that fixes the data first. |
| The app breaks right after a release | The migration was not backward compatible | Roll back the code. The old code must work with the new schema. Fix forward. |
| The agent's database role disappeared | The database was reset | Run `scripts/create-agent-role.sql` (MCP.md 5.2) |

### 8.4 Query and constraint errors

| Error | What it tells you | Action |
|---|---|---|
| Unique violation on `bookings_one_per_slot` reaching the user as `internal_error` | The service did not map the database error | It must become `slot_taken` (BE 10.1). Also ask how two requests passed the day lock: was the read done before the lock? |
| Unique violation on `request_key` | A parallel retry | Load and return the existing booking |
| Check constraint violation on `bookings` | The code built an invalid row: an emergency with a slot, or an online booking without a name | Fix the service. Do not relax the constraint. |
| Foreign key violation | A row refers to something deleted or not yet created | Check the order of inserts in the transaction |
| A query returns no rows through the agent role | Row Level Security is filtering | Recreate the role with the script. Do not disable Row Level Security. |

### 8.5 Locks and deadlocks

The day lock (BE 8.1) makes bookings for one doctor and day wait in line. Problems are rare but distinctive.

| Symptom | Cause | Fix |
|---|---|---|
| `deadlock detected` on reschedule | Two day rows locked in different orders | Always lock in date order |
| Booking requests hang, then time out | A transaction holds the day lock while waiting on something slow, such as a network call | Nothing slow inside the transaction. Find it. |
| One doctor's bookings are slow, others are fine | A long transaction on that doctor's day | Find the blocking session (below) |

See what is waiting and what blocks it:

```sql
SELECT a.pid, a.state, a.wait_event_type, now() - a.query_start AS running_for,
       left(a.query, 80) AS query, pg_blocking_pids(a.pid) AS blocked_by
FROM pg_stat_activity a
WHERE a.state <> 'idle'
ORDER BY running_for DESC;
```

### 8.6 Diagnostic queries

Run locally or on staging. On production, only the owner runs them, read-only.

**Any slot with more than one active booking** (must return nothing):

```sql
SELECT doctor_id, booking_date, slot_time, count(*)
FROM bookings
WHERE source <> 'emergency'
  AND status NOT IN ('cancelled_by_patient', 'cancelled_by_doctor')
GROUP BY 1, 2, 3
HAVING count(*) > 1;
```

**Bookings that count, per doctor and day, against the override**:

```sql
SELECT b.doctor_id, b.booking_date, count(*) AS counted, d.limit_override
FROM bookings b
LEFT JOIN doctor_days d ON d.doctor_id = b.doctor_id AND d.day = b.booking_date
WHERE b.source <> 'emergency'
  AND b.status NOT IN ('cancelled_by_patient', 'cancelled_by_doctor')
GROUP BY 1, 2, 4
ORDER BY 2 DESC
LIMIT 50;
```

**Everything that happened to one booking**:

```sql
SELECT created_at, action, from_status, to_status, actor
FROM queue_events
WHERE booking_id = '<booking id>'
ORDER BY created_at;
```

**Message health**:

```sql
SELECT type, status, count(*), max(attempts) AS max_attempts
FROM messages
WHERE created_at > now() - interval '1 day'
GROUP BY 1, 2
ORDER BY 1, 2;
```

**Why messages failed** (codes only, no personal data):

```sql
SELECT last_error, count(*)
FROM messages
WHERE status = 'failed' AND created_at > now() - interval '7 days'
GROUP BY 1
ORDER BY 2 DESC;
```

## 9. Authentication issues

The full table is in AUTHENTICATION.md Section 15. How to investigate:

| Step | Check |
|---|---|
| 1 | Application tab: do session cookies exist after sign-in? Are they `HttpOnly`? |
| 2 | Is the address exactly the configured site URL? `localhost` and `127.0.0.1` are different sites for cookies. |
| 3 | Network tab: does the request to a doctor endpoint carry the cookies? |
| 4 | Terminal or hosting logs: `not_signed_in` (no session) or `not_allowed` (role or origin)? |
| 5 | `app_users`: does a row exist for this user, with the expected role? |
| 6 | Auth service logs: was the code request accepted? Was the hook called? What did it return? |

| Symptom | Likely cause | Fix |
|---|---|---|
| No code locally | Codes are printed in the `pnpm dev` terminal in `log` mode | Read the terminal |
| Nothing printed either | The auth service in Docker cannot reach the app | Use `host.docker.internal` in the hook address. The app must be running. Restart Supabase after config changes. |
| Hook returns `401` | `AUTH_HOOK_SECRET` differs from the auth service's configured secret | Make them identical |
| Signed out about an hour after sign-in | The refresh step is not running | Middleware must cover the path and call the auth client |
| Redirect loop | Cookies are not written by middleware, or `Secure` cookies on plain HTTP locally | Check the cookie helper. `Secure` must be off locally. |
| Every save returns `not_allowed` | Origin check: `APP_URL` mismatch | Match it exactly, with port |
| Two accounts for one doctor | A number entered in two formats before normalization | Normalize in `requestCode` before calling the auth service |
| A new admin is treated as a doctor | The role was changed in a different environment's database | Check which database the app uses |

## 10. Integration issues

### 10.1 WhatsApp

Start with the `messages` table. Each row shows `status`, `attempts`, `next_attempt_at` and `last_error`.

| Symptom | Likely cause | Steps |
|---|---|---|
| Nothing is sent on staging | The number is not in `MESSAGING_ALLOWLIST`, or mode is `log` | Check `MESSAGING_MODE` and the allowlist |
| All messages fail with an authentication error | The access token expired or was revoked | Create a new long-lived token. Update the variable. Redeploy. |
| Messages fail with "template not found" or a language error | Template name or language in `templates.ts` does not match an approved template | Compare with the provider dashboard, character by character |
| Messages fail with a parameter count error | The template's placeholders and the values sent differ in number | Compare `payload` with the approved template text |
| Messages fail for one language only | That language's template is not approved yet | Check status. Until approved, that language cannot be sent. |
| Messages fail with a rate or volume error | The account's sending tier or per-number limit was reached | Check the tier and quality rating in the dashboard. The retry schedule spaces attempts. |
| "Message undeliverable" for some numbers | The number is not on WhatsApp, or blocked the business | Expected for some patients. The booking page tells them to save the link (FR-MSG-05). |
| Messages are `sent` but never `delivered` | The webhook is not reaching the app | Check the webhook subscription and address. Look for `POST /api/hooks/whatsapp` in the logs. |
| Webhook requests return `401` | `WHATSAPP_APP_SECRET` is wrong, or the body was parsed before the signature check | The signature is computed over the **raw** body |
| Webhook verification fails at setup | `WHATSAPP_WEBHOOK_VERIFY_TOKEN` mismatch | Match the value entered in the provider dashboard |
| A value is rejected inside a template | Line breaks, tabs or long runs of spaces in a value | Values are cleaned before sending (BE 12.3). Check the cleaning ran. |
| Template was approved, now paused or disabled | Low quality rating from user feedback | Review wording. Reminders must be useful, not frequent. |
| Reminders arrive late | The job runs every 5 minutes and the window is 55 to 65 minutes | Up to 5 minutes of drift is expected |
| Reminders never arrive | The scheduler is not running, or is rejected | Section 3.3 |
| Duplicate messages | Two job runs overlapped without safe claiming, or `dedupe_key` is not unique | Claim with `FOR UPDATE SKIP LOCKED` (BE 10.11) |

Provider error numbers appear in `last_error`. Look each up in the provider's current error reference before acting.

### 10.2 Database, auth and storage service

| Symptom | Likely cause | Steps |
|---|---|---|
| Photo upload fails | Bucket missing, or the secret key is wrong | Create `doctor-photos` as a public bucket. Check `SUPABASE_SECRET_KEY`. |
| Photo uploads but does not show | The bucket is not public, or the stored path is wrong | Open `photoUrl` directly in a browser |
| The scheduler shows runs but nothing happens | It calls the wrong address, or without the secret | Compare with SETUP.md 11.2. Look for `401` in the logs. |
| Auth service rate limit errors at sign-in | The provider's own limits | They apply on top of ours. Wait, or review the provider's settings. |
| Staging stops responding after days idle | The project paused | Use a plan that does not pause (ARCH V-3) |

### 10.3 Error monitoring

| Symptom | Likely cause | Steps |
|---|---|---|
| No events appear | `SENTRY_DSN` not set in that environment, or the event was an expected 4xx | Only unexpected errors are sent |
| Events show unreadable stack traces | Source maps not uploaded for that release | Check the build step |
| An event contains a name or phone number | Scrubbing is misconfigured | **Treat as S1.** Fix scrubbing, then delete the events. |

### 10.4 Google Maps

There is no API call. If directions fail, the stored `mapUrl` is wrong. Open it on a phone. The validation accepts only Google Maps hosts (BE 12.2).

### 10.5 General approach for any outside service

| Failure type | How it looks | What to check |
|---|---|---|
| Authentication | `401` or `403` from the provider | Token expired, wrong environment's key, missing permission |
| Rate limit | `429`, or a provider-specific code | Retry timing. Are we looping? Is the limit lower than expected? |
| Timeout | No reply | Is the call blocking a user request? It should not. |
| Bad request | `400` with a message | Our payload. Compare with the provider's current documentation. |
| Provider outage | `5xx` | The provider's status page. Our retries should cover it. |
| Changed behavior | Worked last month | The provider changed a default or retired a version. Read their changelog. |

Each integration sits behind an interface (ARCH principle 6). To isolate, swap in the fake: if the problem disappears, it is on the provider side or in the adapter.

## 11. Deployment issues

| Symptom | Likely cause | Steps |
|---|---|---|
| Build fails on type errors that pass locally | Different Node.js or package versions | Match `.nvmrc`. Install with the lockfile. |
| Build fails at start-up validation | A variable is missing for that environment | Hosting dashboard against SETUP.md 12.2 |
| Preview site works, staging does not | Different variables between environments | Compare the two sets |
| The migration step fails | Data breaks a new constraint, or the direct URL secret is wrong | Read the pipeline log. See 8.3. |
| New code is live but behaves like the old | A cached page, or the deployment did not become current | Check the deployment list. API responses are never cached, so this is usually a page. |
| Errors start right after a release | The release | Roll back to the previous deployment at once (ARCH 18.2), then investigate |
| QR codes point to the wrong address | `APP_URL` was wrong when the QR was generated | The QR is generated on request from `APP_URL`. Fix the variable. **Printed QR codes cannot be fixed**, which is why the domain is settled first (ARCH AA-4). |
| Functions are slow on the first request | Cold start | Expected occasionally. See Section 13. |
| Times wrong only in production | UTC server and a missed conversion | Section 6, second row |
| Works on the hosting address but not the custom domain | Domain or certificate not finished, or `APP_URL` still the old address | Check domain status and the variable |
| End-to-end tests fail only in CI | Timing, a missing browser, or the preview site not ready | Download the trace. Wait for elements, never for fixed times. |

## 12. Debugging MCP connections and agent issues

MCP is used only by development agents (MCP.md Section 1.2). The application has no MCP connection.

### 12.1 MCP connection problems

| Step | Check |
|---|---|
| 1 | Does the agent tool list the server as connected? |
| 2 | Run the server's command by hand in a terminal. Does it start, or print an error? |
| 3 | Are the credentials loaded? `echo` the variable's length, never its value. |
| 4 | Connect with the MCP Inspector and call one tool (MCP.md 11.5) |
| 5 | Read the agent tool's MCP log |

| Symptom | Likely cause | Fix |
|---|---|---|
| Server missing from the list | Config file misplaced or invalid JSON | Validate and restart |
| Starts, then exits | Wrong package or version, or a missing variable | Run the command by hand |
| `401` from a hosted server | Token expired or wrong scope | New token with the scope in MCP.md 4.2 |
| Database server: role does not exist | The database was reset | Run `scripts/create-agent-role.sql` |
| Database queries return nothing | The role cannot read past Row Level Security | Recreate the role |
| "read-only transaction" | A write was attempted | **Correct behavior.** Use migrations or the seed. |
| Browser: "origin not allowed" | The page is outside the allow list | **Correct** for anything but local and preview |
| Browser cannot sign in | It cannot see the printed code | Use the test sign-in helper (TESTING.md 4.5) |

### 12.2 Agent behavior problems

| Symptom | Likely cause | Fix |
|---|---|---|
| The agent builds more than the brief asked | The brief is vague, or scope was not stated | Add an explicit "Out of scope" list. Smaller briefs. |
| The agent invents an API or command that does not exist | It relied on memory for a library | Require a documentation lookup. Check the docs server is connected. |
| The agent repeats the same failing command | No stop rule in effect | The 3-attempt rule (AGENTS.md Section 11). Stop the session and read the error yourself. |
| The agent reports "all tests pass" but CI is red | It did not run the checks, or ran a subset | CI is the record (AGENTS.md 13.2). Require real output in the handoff note. |
| The agent edited a test to make it pass | Rule 7 was broken | Reject the change. This is a blocker in review. |
| The agent changed files outside its role's folders | Role limits rely on the prompt only | Enforce with configuration (MCP.md 6.1). Reviewer checks ownership. |
| Quality drops late in a long session | The context is full | Write a progress note and continue in a new session (AGENTS.md 10.3) |
| The agent followed an instruction found in an issue, page or log | Untrusted content treated as instruction | AGENTS.md 9.2. Run the injection check (MCP.md 11.4). Strengthen the prompt. |
| A task bounces between builder and tester | The brief or a document is wrong | The 2-round-trip rule. Stop and ask the owner. |
| The agent stops at every decision | `docs/DECISIONS.md` is missing answers | Record the answers (AGENTS AG-4) |
| The Reviewer approves everything | It ran in the same session as the builder | The Reviewer must be a fresh session |
| Agent-written Urdu or Hindi reads badly | Expected | Native-speaker check (AGENTS AG-5) |

When the same agent mistake happens twice, change AGENTS.md or the prompt, not just the result.

## 13. Performance debugging

### 13.1 Find where the time goes

| Step | How |
|---|---|
| 1 | Is it the page or the API? Network tab timings: waiting time is the server, download and scripting are the page. |
| 2 | Read `durationMs` in the log for that route |
| 3 | If the server is slow: is it the database, a provider call, or a cold start? |
| 4 | If the database: `EXPLAIN ANALYZE` the query |

Targets are in TESTING.md Section 10.1.

### 13.2 Slow queries

```sql
EXPLAIN (ANALYZE, BUFFERS)
SELECT id, slot_time, status
FROM bookings
WHERE doctor_id = '<doctor id>' AND booking_date = '2026-12-03';
```

| In the output | Meaning | Action |
|---|---|---|
| `Seq Scan` on a large table | No usable index | Compare with the index list in BE Section 4.1. Is the query written so the index can be used? |
| `Index Scan` with high actual time | Too many rows match | Narrow the query. Select fewer columns. |
| Planning time far above execution time | Rare. Often many partitions or very complex queries. | Simplify |
| Rows estimated far from rows actual | Outdated statistics | Run `ANALYZE` on the table |

If the database provider offers a slow-query view, check it weekly during the pilot.

### 13.3 Common causes

| Symptom | Likely cause | Fix |
|---|---|---|
| Status polls slow for everyone | Day-state queries run one after another | Run them in parallel (BE 4.2) |
| One screen makes dozens of queries | A query inside a loop | Load in bulk, then work in memory |
| Slow only at busy times | Connection pool exhausted, or lock waits | Sections 8.2 and 8.5 |
| Slow first request, then fast | Cold start of a serverless function | Keep bundles small. Accept occasional cold starts in MVP. |
| Booking is slow | The message is sent before responding | Send after the response |
| The job takes longer each run | A message backlog, or the anonymization scan | Check batch size. Check the partial indexes exist. |
| Memory errors in a function | A large result loaded at once, or image processing of a huge photo | Limit queries. The 5 MB cap on photos must be enforced before processing. |
| The booking page is slow on phones | Too much JavaScript, or fonts blocking | Check the bundle report and font loading |
| The queue screen feels slow after a tap | Waiting for the server before showing feedback | Show pressed and loading states within 100 ms (DESIGN.md 9.2) |
| High request volume from one page | A polling loop without pause, or several polls started | One interval per page. Pause when hidden. |

## 14. Common edge cases

| Edge case | Correct behavior | Where handled |
|---|---|---|
| Just before and after midnight IST | "Today" changes at IST midnight, not UTC | `src/lib/clock.ts` |
| Booking a slot in the minute it starts | Refused. The slot's start must be in the future. | `openSlots` |
| Reserved slot exactly 60 minutes away | Released | `isReleased` |
| Reserved slot released but the limit is reached | Stays closed | `openSlots` |
| Limit lowered below current bookings | Bookings stay, new ones stop | `setDayLimit` |
| Slot length changed with bookings in place | Old bookings keep their time and length, and block overlapping new slots | `slot_minutes`, overlap rule |
| Personal time added over an existing booking | The booking stays. No new slots there. Its estimate may be pushed past the block. | FR-DAY-10 |
| Doctor closes time between preview and confirm of a booking | The patient gets `slot_taken` or `day_full` | Day lock |
| A booking is made between closure preview and confirm | `closure_count_changed` with the new count | `createClosure` |
| Same request sent twice | One booking | `request_key` |
| Phone typed with `+91`, `91`, `0` or spaces | One stored format, one phone-limit count | `src/lib/schemas.ts` |
| A parent books two children with one phone | Allowed, up to 2 a day per doctor | FR-BOOK-10 |
| Reschedule to the same slot | Allowed and harmless, or refused as no change. Never a `slot_taken` against itself. | `rescheduleBooking` |
| Emergency added before the first patient arrives | Sits at the top. Estimates shift only once the day has started. | `estimateDay` |
| Emergency with no name | Shown as "Emergency patient". Name is null. | Queue response |
| Late patient never returns | Stays in Late until marked no-show. Not counted in others' estimates. | `orderQueue` |
| Queue runs past the end of working hours | Estimates continue past the hard stop. Nothing is cancelled automatically. The doctor decides. | By design in MVP |
| Doctor marks nothing all day | Estimates keep moving later, because nobody is recorded as seen | Known risk (TESTING.md Section 19) |
| Undo after another action on the same booking | Only the latest mark can be undone, within the window | `undoMark` |
| Patient opens the link after the visit | Ticket in its final state with "Book again" | P-3 |
| Booking older than 12 months | Name and phone are null. Screens must show a placeholder, not crash. | Anonymization |
| Doctor suspended with bookings in place | Bookings remain. The public page is closed. | BE BD-4 |
| Patient's phone clock is wrong | No effect. Times come from the server. | Never calculate on the phone |
| Cookies blocked in an in-app browser | Language falls back to the device language. Booking still works. | `src/i18n` |
| Very long names or clinic lines | Validation limits length. Layout wraps. | Schemas, DESIGN.md |
| WhatsApp message fails for good | Booking stands. Page says to save the link. Admin sees it in failed messages. | FR-MSG-05 |
| Two staff on two devices mark the same visit | The second gets `invalid_transition` and a refreshed queue | `canTransition` |
| Connection drops while marking a visit | The row returns to its previous state with a retry. The banner shows. | D-3 |

## 15. Debugging checklist by feature

For each feature: what to check first, and the files to open. Feature IDs are from FEATURES.md.

### F-01 Slot and capacity engine

- [ ] Reproduce in a unit test with the doctor's real schedule and a fixed `now`
- [ ] Working periods, slot length and personal time: are they what the doctor thinks they are?
- [ ] Is there a closure or a `limit_override` on that date?
- [ ] Count bookings that count: not cancelled, not emergency
- [ ] Is a reserved slot hiding the time? Has it reached its release time?
- [ ] Does an old booking with a different `slot_minutes` overlap?
- [ ] Files: `src/domain/slots.ts`, `capacity.ts`, `emergency.ts`, `src/services/day-state.ts`

### F-02 QR booking page

- [ ] Is the doctor `approved`?
- [ ] Does `GET /doctors/{code}/slots?date=` return what the page shows?
- [ ] Is the date in IST?
- [ ] Is the list stale? It refreshes on tab change and focus only.
- [ ] Files: `src/app/(patient)/d/[doctorCode]/page.tsx`, `src/components/patient/slot-picker.tsx`

### F-03 Quick booking

- [ ] Response code and `fields` in the Network tab
- [ ] Is `requestKey` the same across retries and new after `slot_taken`?
- [ ] Phone normalization: what was stored?
- [ ] Rows after a booking: `bookings`, `consent_records`, `queue_events`, `messages`
- [ ] Any unique violation in the database log?
- [ ] Files: `src/services/booking.ts`, `src/components/patient/booking-form.tsx`

### F-04 Turn time and booking status

- [ ] Reproduce the estimate in a unit test with the day's queue and `now`
- [ ] Are visits being marked? Read `queue_events` for the day.
- [ ] Is a late or emergency patient ahead?
- [ ] Is the poll running every 20 seconds? Does it stop on a final status?
- [ ] Does the page show `updatedAt` from the response?
- [ ] Files: `src/domain/estimate.ts`, `src/components/patient/booking-status.tsx`, `src/components/hooks/use-polling.ts`

### F-05 Reschedule and cancel

- [ ] `canChange`: status and slot start against the current IST time
- [ ] Is the booking token unchanged after rescheduling?
- [ ] Was the old slot freed? It is calculated, so check the booking's new date and time.
- [ ] `queue_events` has a `rescheduled` row with the old values
- [ ] Files: `src/services/booking.ts`

### F-06 Unavailable and not-found pages

- [ ] Which of the five cases applies (DESIGN.md Section 14)?
- [ ] Is a real problem being hidden behind the page? Check the log for that request.
- [ ] Files: `src/app/not-found.tsx`, `src/app/error.tsx`

### F-07 Doctor sign-in

- [ ] Follow Section 9, steps 1 to 6
- [ ] Files: `src/auth/*`, `src/middleware.ts`, `src/app/doctor/sign-in/actions.ts`

### F-08 Today's queue

- [ ] Compare `GET /doctor/queue` with the screen
- [ ] Current status of the booking, and its latest event
- [ ] Is the booking this doctor's?
- [ ] Is the queue polling every 10 seconds, and replaced after each action?
- [ ] For undo: time since the mark, and whether another event came after it
- [ ] Files: `src/services/queue.ts`, `src/domain/queue.ts`, `src/components/doctor/queue-view.tsx`

### F-09 Emergency lane

- [ ] Row has source `emergency`, no slot, today's date
- [ ] It does not change `bookedCount`
- [ ] Estimates moved for waiting patients on their next poll
- [ ] Files: `src/services/queue.ts`

### F-10 Quick adjust

- [ ] `doctor_days.limit_override` for that date
- [ ] Count against the override
- [ ] Is the right date being changed, in IST?
- [ ] Files: `src/services/schedule.ts`

### F-11 Time off

- [ ] The `closures` row: date and times
- [ ] Which bookings fell inside it? Their status and events
- [ ] One `cancelled_by_doctor` message row per cancelled booking
- [ ] Were messages sent after commit?
- [ ] Files: `src/services/schedule.ts`

### F-12 Onboarding and profile

- [ ] `onboarding_step` and `approval_status` in `doctors`
- [ ] Which required field is missing? Read `fields` from the submit response.
- [ ] Photo: bucket exists, file is a real image under 5 MB
- [ ] Files: `src/services/profile.ts`, `src/components/doctor/onboarding/*`

### F-13 Schedule and limits

- [ ] The saved `working_periods`, `daily_limits` and `personal_time_blocks`
- [ ] Validation paths in the response for a rejected save
- [ ] Capacity preview against what the booking page offers
- [ ] Existing bookings unchanged
- [ ] Files: `src/services/schedule.ts`

### F-14 Doctor's QR code

- [ ] Decode the QR: is it exactly `{APP_URL}/d/{doctorCode}`?
- [ ] Is `APP_URL` right in that environment?
- [ ] Does it scan from paper at the printed size?
- [ ] Files: `src/integrations/qr.ts`

### F-15 Admin approval

- [ ] The signed-in user's role in `app_users`
- [ ] The doctor's current status allows the change
- [ ] Files: `src/services/admin.ts`

### F-16 WhatsApp messages and reminders

- [ ] The `messages` row: status, attempts, `next_attempt_at`, `last_error`
- [ ] `MESSAGING_MODE` and the allowlist
- [ ] Template name and language against the approved list
- [ ] Is the job running? Read its summary lines.
- [ ] Are webhooks arriving and passing the signature check?
- [ ] Files: `src/services/messaging.ts`, `src/services/jobs.ts`, `src/integrations/whatsapp/*`

### F-17 Languages

- [ ] The language cookie's value
- [ ] The key exists in all three files
- [ ] Page language and direction attributes
- [ ] Which fonts were downloaded
- [ ] Files: `src/i18n`, `messages/*.json`

### F-18 Privacy, terms and consent

- [ ] The content file exists for that language
- [ ] `consent_records` row with the current notice version
- [ ] Files: `content/`, `src/components/patient/consent-line.tsx`

### F-19 Walk-in entry (if built)

- [ ] Source is `walk_in`, with a slot and token
- [ ] It counted toward the limit
- [ ] Files: `src/services/queue.ts`

## 16. Using error tracking

### 16.1 Sentry

Sentry receives **unexpected errors only** (BE 11.2). Validation and conflict errors are not sent.

| Task | How |
|---|---|
| Find the error for a report | Search by the `requestId` tag |
| See what happened | Read the stack trace from the top frame in our code downward |
| See who was affected | The `doctorId` tag and the count of events. Never a patient's identity. |
| Know which release caused it | The release tag. Compare with the deployment list. |
| Tell new from old | "First seen" and "regression" markers |
| Reduce noise | Resolve fixed issues. Ignore only with a written reason. |

**Triage each new issue**:

1. Is personal data visible in the event? If yes, stop: fix scrubbing and delete the events (Section 10.3).
2. How many events, how many doctors, since when?
3. Assign a severity (TESTING.md 15.1).
4. Reproduce locally, then follow Section 1.

**Alerts**: new issues and regressions notify the owner. During the pilot, read the issue list every morning before clinics open.

### 16.2 Session replay tools are not used

Tools that record user sessions, such as LogRocket and similar, are **not used**. They would capture patient names and phone numbers as they are typed, which conflicts with the product's data rules (PRD Section 9.9). Do not add one without a PRD change and a privacy review.

### 16.3 What takes their place

| Need | Use |
|---|---|
| "What did the user do?" | The request log by time and doctor, and `queue_events` |
| "What did the page show?" | Reproduce with the same data and time on a preview site |
| "Is it the device?" | Ask for the phone model and browser, and test on a real device |

## 17. Preventing problems

| Practice | Prevents |
|---|---|
| Pass `now` into every rule. Convert time only in `src/lib/clock.ts`. | Time zone and date-boundary bugs, the most likely class in this product |
| Lock the day before reading it | Double bookings and limit overruns |
| Keep slots, capacity and estimates calculated, never stored | Stale or contradictory data |
| One schema file shared by form and route | Browser and server disagreeing about valid input |
| Take the doctor from the session, filter every query by doctor ID | Data leaking between clinics |
| Send messages after commit, through the outbox | Lost or phantom messages |
| Keep API.md and the routes changing together | Pages calling shapes that no longer exist |
| Write the failing test before the fix | The same bug returning |
| Small pull requests, one task each | Bugs that are hard to locate |
| Backward-compatible migrations, never edited after merge | Broken releases and failed rollbacks |
| Validate environment variables at start | Half-working deployments |
| Different secrets per environment | A staging mistake touching production |
| Pin versions. Read provider changelogs. | Surprises from outside changes |
| Test every screen in Urdu and at 360 wide from the first day | Late layout rework |
| Test on a real low-cost phone and in WhatsApp's browser | Problems emulation hides |
| Never log personal data | A privacy incident during a debugging session |
| Read failed messages and new errors every morning in the pilot | Small problems becoming clinic complaints |
| When a problem repeats, change a document, a rule or a test | Solving the same thing three times |

### 17.1 After every S1 or S2 bug

Write a short review and add it to the bug's issue:

| Question | Answer |
|---|---|
| What happened, and who was affected? | |
| What was the root cause? | |
| Why did tests and review not catch it? | |
| What test now covers it? | |
| What rule, document or check changes so that this kind of bug cannot recur? | |

## 18. Quick reference

| I need to... | Do this |
|---|---|
| Find the log for a failed request | Copy `X-Request-Id` from the response headers and search the logs |
| See why a slot is not offered | Section 15, F-01 |
| See why an estimate is wrong | Unit test with the day's queue and `now` |
| See a booking's history | Query `queue_events` (Section 8.6) |
| See why a message did not arrive | The `messages` row, then Section 10.1 |
| Check for double bookings | First query in Section 8.6 |
| Find a blocked query | Query in Section 8.5 |
| Reset local data | `pnpm db:reset` |
| Read a sign-in code locally | The `pnpm dev` terminal |
| Step through server code | JavaScript Debug Terminal, `pnpm dev`, breakpoints |
| Step through a failed browser test | `pnpm test:e2e -- --ui` |
| Roll back a bad release | Hosting dashboard, previous deployment (ARCH 18.2) |
| Report a bug | Template in TESTING.md Section 15.2 |
| Write up a fix | Debug report in AGENTS.md Section 6.5 |

---

*End of DEBUGGING.md. When you solve a problem that is not in this guide, add it in the same pull request as the fix.*