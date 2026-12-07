# INTEGRATIONS.md: Doctor QR

| | |
|---|---|
| Product | Doctor QR (working name) |
| Document | Implementation guide for all external integrations |
| Depends on | PRD.md, DESIGN.md, ARCHITECTURE.md, BACKEND.md v0.2, API.md, AGENTS.md, PLAN.md, SETUP.md, FEATURES.md, AUTHENTICATION.md, MCP.md, TESTING.md, DEBUGGING.md |
| Version | 0.1 (draft) |
| Date | 2 December 2026 |

**How to read this document**

- "ARCH" is ARCHITECTURE.md and "BE" is BACKEND.md. This guide expands ARCH Section 12 and SETUP.md Section 11, and is built mainly in PLAN tasks T-60 to T-64, T-68, T-75 and T-80.
- DATABASE.md did not exist when this was written. Tables are in BE Section 3.
- Provider APIs, dashboards, prices and limits change. This guide fixes **how each service is used in this project**. Request and response examples show the general shape. Where a detail may have changed, it says **confirm in current docs**.
- Links point to each provider's documentation home or section, because deep links move.
- **[INTEGRATION DECISION ID-n]** marks a choice that needs the owner's approval. They are listed in Section 14.

---

## 1. Integration overview

### 1.1 Services used in MVP

| # | Service | Purpose in this project | Called from | Needed locally |
|---|---|---|---|---|
| 1 | WhatsApp Business Platform (Cloud API) | Booking confirmations, reschedule notices, reminders, cancellations by the doctor, and sign-in codes | `src/integrations/whatsapp/` | No. Messages are printed. |
| 2 | Supabase PostgreSQL | All application data | `src/db/` | Local instance |
| 3 | Supabase Auth | Doctor and admin sign-in with a one-time code | `src/auth/` | Local instance |
| 4 | Supabase Storage | Doctor profile photos | `src/integrations/storage.ts` | Local instance |
| 5 | Supabase Cron | Calls the scheduled job every 5 minutes | Configured in the database project | No. Run the job by hand. |
| 6 | Vercel | Hosting, preview sites, releases | Not called by the app | No |
| 7 | Sentry | Error monitoring | SDK | No |
| 8 | Google Maps | Directions to the clinic | A plain link. No API call. | Works as is |
| 9 | GitHub and GitHub Actions | Code hosting and CI | Not called by the app | No |

QR codes are generated inside the app with a library (`src/integrations/qr.ts`). That is not an external service.

### 1.2 Services deliberately not used

| Service type | Status | Reason |
|---|---|---|
| AI model APIs | **Not used** | No AI in the product (ARCH Section 13) |
| Payment gateway, UPI | Not in MVP | PRD "Later" |
| SMS | Not in MVP | PRD "Next". Needs telecom sender registration. |
| Email service | Not used | No email is collected. Only needed if the sign-in fallback is chosen (AUTHENTICATION.md Section 14). |
| Analytics and session replay | **Not used** | Would capture personal data (DEBUGGING.md 16.2). See PLAN PL-1. |
| Google Maps APIs | Not used | A link is enough. No key, no cost. |
| Calendar sync, health records, labs and pharmacies | Not in MVP | PRD "Later" |
| Search, cache server, message queue | Not used | Not needed at MVP scale (ARCH 2.1) |

### 1.3 How integrations sit in the code

```mermaid
flowchart LR
    SVC["Services<br/>src/services"] --> IF["Interfaces<br/>MessagingProvider,<br/>storage, qr"]
    IF --> REAL["Real adapters<br/>src/integrations"]
    IF --> FAKE["Fake adapters<br/>tests and log mode"]
    REAL --> WA["WhatsApp<br/>Cloud API"]
    REAL --> STO["Supabase<br/>Storage"]
    AUTHM["src/auth"] --> SA["Supabase Auth"]
    DBM["src/db"] --> PG[("Supabase<br/>PostgreSQL")]
    CRON["Supabase Cron"] -->|"POST /api/jobs/run"| APP["App routes"]
    WA -->|"POST /api/hooks/whatsapp"| APP
    SA -->|"POST /api/hooks/auth-sms"| APP
    APP --> SEN["Sentry"]
```

Rules that apply to every integration (ARCH principle 6):

1. Services never call a provider directly. They call an interface.
2. Every interface has a fake used in tests and local development.
3. Provider-specific names, URLs and payloads live only inside `src/integrations` and `src/auth`.
4. Secrets are read only through `src/lib/env.ts`.

## 2. Environment variables

All integration variables in one place. The complete `.env.example` is in SETUP.md Section 5.3.

```bash
# --- Supabase: database ---
DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:54322/postgres        # pooled in staging and production
DATABASE_URL_DIRECT=postgresql://postgres:postgres@127.0.0.1:54322/postgres # migrations only

# --- Supabase: auth and storage ---
SUPABASE_URL=http://127.0.0.1:54321
SUPABASE_PUBLIC_KEY=paste-the-public-key-here
SUPABASE_SECRET_KEY=paste-the-secret-key-here
AUTH_HOOK_SECRET=paste-a-generated-secret-here

# --- WhatsApp (leave empty while MESSAGING_MODE=log) ---
WHATSAPP_ACCESS_TOKEN=
WHATSAPP_PHONE_NUMBER_ID=
WHATSAPP_APP_SECRET=
WHATSAPP_WEBHOOK_VERIFY_TOKEN=

# --- Messaging behavior ---
MESSAGING_MODE=log            # log | allowlist | live
MESSAGING_ALLOWLIST=          # comma-separated numbers for "allowlist" mode

# --- Scheduler ---
CRON_SECRET=paste-a-generated-secret-here

# --- Sentry (empty locally) ---
SENTRY_DSN=
```

| Variable | Service | Secret | Where the value comes from |
|---|---|---|---|
| `DATABASE_URL`, `DATABASE_URL_DIRECT` | Supabase PostgreSQL | Yes | Project settings, database connection strings |
| `SUPABASE_URL`, `SUPABASE_PUBLIC_KEY` | Supabase | No | Project settings, API |
| `SUPABASE_SECRET_KEY` | Supabase | Yes | Project settings, API |
| `AUTH_HOOK_SECRET` | Supabase Auth | Yes | Generated when the hook is configured |
| `WHATSAPP_ACCESS_TOKEN` | WhatsApp | Yes | Meta Business settings, system user token |
| `WHATSAPP_PHONE_NUMBER_ID` | WhatsApp | No | WhatsApp product page in the Meta app |
| `WHATSAPP_APP_SECRET` | WhatsApp | Yes | Meta app, basic settings |
| `WHATSAPP_WEBHOOK_VERIFY_TOKEN` | WhatsApp | Yes | You invent it: `openssl rand -base64 32` |
| `CRON_SECRET` | Supabase Cron | Yes | You invent it |
| `SENTRY_DSN` | Sentry | No | Sentry project settings |

Sentry build-time variables for uploading source maps (an auth token, organization and project names) are set in the hosting dashboard and CI only. **Confirm their current names in Sentry's Next.js guide.** They are not read by the running app.

## 3. WhatsApp Business Platform

Documentation: `https://developers.facebook.com/docs/whatsapp`

### 3.1 Use cases in this project

| Message | When | Template category | Languages | PRD |
|---|---|---|---|---|
| Booking confirmation | A booking is created | Utility | en, hi, ur | FR-MSG-01 |
| Reschedule confirmation | A booking is moved | Utility | en, hi, ur | FR-BOOK-13 |
| Visit reminder | 60 minutes before the slot | Utility | en, hi, ur | FR-MSG-02 |
| Cancelled by doctor | The doctor closes time containing the booking | Utility | en, hi, ur | FR-DAY-09 |
| Sign-in code | A doctor signs in | Authentication | en | AUTHENTICATION.md |

All are **template messages**: the business writes to the person first, so free-form text is not allowed. The app never reads or replies to incoming WhatsApp messages in MVP.

### 3.2 Getting credentials

This has the longest waiting time in the project. Start in week 1 (PLAN O-03). **Confirm each step in current docs.**

| Step | Action | Result |
|---|---|---|
| 1 | Create a Meta Business account at `https://business.facebook.com` | A business portfolio |
| 2 | Complete **business verification** with business documents (ARCH AA-3) | Higher sending limits and a visible business name |
| 3 | Create an app at `https://developers.facebook.com/apps` and add the WhatsApp product | App ID, **app secret** |
| 4 | Create or connect a WhatsApp Business account and register a sending phone number. The number must not be in use on the WhatsApp phone app. | **Phone number ID** |
| 5 | In Business settings, create a system user, give it access to the app and the WhatsApp account, and generate a token with the messaging permission | A long-lived **access token** |
| 6 | Add a payment method to the WhatsApp Business account | Required before sending at volume |
| 7 | Register the webhook (Section 3.6) | Delivery results |
| 8 | Create and submit the templates (Section 3.4) | Approved templates |

Use **two sending numbers**: a test number for staging and the real one for production. Meta provides a test number for development. **[ID-1]**

### 3.3 Configuration in the app

| File | Contents |
|---|---|
| `src/integrations/whatsapp/provider.ts` | The `MessagingProvider` interface |
| `src/integrations/whatsapp/cloud-api.ts` | The real client |
| `src/integrations/whatsapp/fake.ts` | Records messages in memory and prints them |
| `src/integrations/whatsapp/templates.ts` | Template name and language code for each message type |
| `src/integrations/whatsapp/webhook.ts` | Signature check and payload parsing |
| `src/services/messaging.ts` | Outbox, sending, retries (BE 8.4, 10.11) |

The interface, in outline:

```ts
interface MessagingProvider {
  sendBookingMessage(input: {
    type: "confirmation" | "reschedule" | "reminder" | "cancelled_by_doctor";
    language: "en" | "hi" | "ur";
    toPhone: string;                 // E.164
    values: { doctorName: string; date: string; timeRange: string; bookingToken: string };
  }): Promise<{ providerMessageId: string }>;

  sendSignInCode(input: { toPhone: string; code: string }): Promise<void>;
}
```

Which implementation is used:

| `MESSAGING_MODE` | Behavior | Used in |
|---|---|---|
| `log` | Fake provider. Prints the message. Sends nothing. | Local, preview, CI, all agent sessions |
| `allowlist` | Real provider, but only to numbers in `MESSAGING_ALLOWLIST`. Others are logged and marked sent. | Staging |
| `live` | Real provider | Production only |

The API version is one constant in `cloud-api.ts`. Meta retires old versions on a schedule, so review it every few months.

### 3.4 Templates

Template names used by this project, defined once in `templates.ts`:

| Message type | Template name | Body variables |
|---|---|---|
| `confirmation` | `doctorqr_booking_confirmed` | Doctor name, date, time range |
| `reschedule` | `doctorqr_booking_moved` | Doctor name, new date, new time range |
| `reminder` | `doctorqr_visit_reminder` | Doctor name, time range |
| `cancelled_by_doctor` | `doctorqr_booking_cancelled` | Doctor name, date |
| Sign-in code | `doctorqr_signin_code` | The code |

Each patient template has a **link button** whose address is `https://<your-domain>/b/{{1}}`, with the booking token as the button's variable (FR-MSG-03). The cancellation template's button points to the doctor's booking page instead, `https://<your-domain>/d/{{1}}`, so the patient can book again.

Draft English text, for the owner to finalize and translate (PLAN O-08):

| Template | Draft body |
|---|---|
| Confirmation | "Your visit with {{1}} is booked for {{2}}. Your turn is around {{3}}. This time can change. Open the link for the latest time." |
| Reschedule | "Your visit with {{1}} has moved to {{2}}. Your turn is around {{3}}. Open the link for the latest time." |
| Reminder | "Reminder: your turn with {{1}} is around {{2}} today. Open the link to check the latest time before you leave." |
| Cancelled | "{{1}} cannot see patients at your booked time on {{2}}, so your booking is cancelled. Use the link to book another time." |

Rules for templates:

- One template per type **per language**. A language that is not approved cannot be sent.
- Values must not contain line breaks, tabs or long runs of spaces (BE 12.3).
- Times in messages use the 12-hour format with am and pm, and Western digits (DESIGN.md DD-3).
- Messages say "around", never an exact time (DESIGN.md Section 17).
- Hindi and Urdu text needs a native-speaker check (AGENTS.md AG-5).
- The authentication template follows Meta's fixed format for one-time codes. **Confirm in current docs.**

### 3.5 Sending a message: request and response

Illustrative shapes. **Confirm in current docs.**

Request:

```http
POST https://graph.facebook.com/<API_VERSION>/<WHATSAPP_PHONE_NUMBER_ID>/messages
Authorization: Bearer <WHATSAPP_ACCESS_TOKEN>
Content-Type: application/json

{
  "messaging_product": "whatsapp",
  "to": "919000000001",
  "type": "template",
  "template": {
    "name": "doctorqr_booking_confirmed",
    "language": { "code": "en" },
    "components": [
      {
        "type": "body",
        "parameters": [
          { "type": "text", "text": "Dr. Aisha Khan" },
          { "type": "text", "text": "Thu 3 Dec" },
          { "type": "text", "text": "10:30 to 10:50 am" }
        ]
      },
      {
        "type": "button",
        "sub_type": "url",
        "index": "0",
        "parameters": [
          { "type": "text", "text": "Zk3vQ9xT1mB7cR2nL8pW4sY6aD0fH5jE" }
        ]
      }
    ]
  }
}
```

Success response:

```json
{
  "messaging_product": "whatsapp",
  "contacts": [ { "input": "919000000001", "wa_id": "919000000001" } ],
  "messages": [ { "id": "wamid.HBgM..." } ]
}
```

The `messages[0].id` value is stored as `messages.provider_message_id`.

Error response:

```json
{
  "error": {
    "message": "(#132001) Template name does not exist in the translation",
    "type": "OAuthException",
    "code": 132001,
    "fbtrace_id": "A1b2C3..."
  }
}
```

Only the numeric `code` is stored, in `messages.last_error`. The message text is never stored, because it can contain the phone number.

### 3.6 Webhook: delivery results

Endpoints: `GET` and `POST /api/hooks/whatsapp` (API.md 9.1, 9.2).

Setup:

1. In the Meta app's WhatsApp configuration, set the callback address to `https://<your-domain>/api/hooks/whatsapp`.
2. Enter the value of `WHATSAPP_WEBHOOK_VERIFY_TOKEN`.
3. Meta calls `GET` with `hub.mode`, `hub.verify_token` and `hub.challenge`. The app echoes the challenge when the token matches.
4. Subscribe to the **messages** field, which carries status updates.

Illustrative delivery event:

```json
{
  "object": "whatsapp_business_account",
  "entry": [
    {
      "changes": [
        {
          "field": "messages",
          "value": {
            "statuses": [
              {
                "id": "wamid.HBgM...",
                "status": "delivered",
                "timestamp": "1796300000",
                "recipient_id": "919000000001"
              }
            ]
          }
        }
      ]
    }
  ]
}
```

Handling (BE 10.12):

1. Compute an HMAC-SHA256 of the **raw request body** with `WHATSAPP_APP_SECRET` and compare it, in constant time, with the `X-Hub-Signature-256` header (`sha256=<hex>`). Mismatch: `401`.
2. For each status, find the message by `provider_message_id`. `delivered` and `read` set `delivered`. `failed` sets `failed` with the error code.
3. Ignore everything else, including incoming messages.
4. Answer `200` at once.

### 3.7 Limits, quotas and cost

**Confirm all of these in current docs and the current rate card.**

| Topic | What to know | Effect here |
|---|---|---|
| Pricing | Template messages are charged per message, by category and by the recipient's country. Authentication and utility have different rates. | Check the India rates for both categories before the pilot |
| Volume estimate | Each booking sends a confirmation and usually a reminder. At 5 pilot clinics with 30 bookings a day: about 300 messages a day. At 50 doctors: about 3,000 a day. | Multiply by the utility rate for a monthly budget **[ID-2]** |
| Messaging limit | A new business number can message only a limited number of **unique people per day**. The limit rises with verification, volume and quality. | Make sure the limit covers pilot volume before launch |
| Throughput | A per-second sending cap applies | The job sends 50 per run. Far below any cap. |
| Quality rating | Blocks and reports from recipients lower the number's rating and can pause templates | Keep messages useful and few. One reminder only. |
| Template review | New and edited templates are reviewed. Editing an approved template sends it back to review. | Finalize wording before submitting |
| Token lifetime | System user tokens can be long-lived or non-expiring. User tokens expire quickly. | Use a system user token |
| API versions | Old versions are retired | Review the version constant periodically |

### 3.8 Errors, retries and fallback

| Situation | Handling |
|---|---|
| Any send failure | The booking stands (FR-MSG-05). The message row stays `pending`. |
| Retry schedule | After 1, 5, 15 and 60 minutes. After 5 attempts: `failed`. |
| Not worth retrying | Template does not exist, wrong parameter count, invalid number. Mark `failed` at once. **[ID-3]** |
| Worth retrying | Timeouts, `5xx`, rate-limit responses |
| Access token rejected | All sends fail. Sentry alerts on the first one. The owner replaces the token. |
| Booking cancelled before sending | The job skips the message |
| Request timeout | 10 seconds per call |
| Fallback for the patient | The confirmation page shows the link and asks the patient to save it. The status page shows a notice when `confirmationMessage` is `failed`. |
| Fallback for sign-in | If WhatsApp codes cannot work at all, switch to email codes (AUTHENTICATION.md Section 14) |
| Fallback channel | None in MVP. SMS is PRD "Next" and would be a second implementation of `MessagingProvider`. |

### 3.9 Testing

| Level | How |
|---|---|
| Automated | The fake provider records every call. Tests assert on type, language, values and count (TESTING.md F-16). |
| Local | `MESSAGING_MODE=log`. Read the printed message in the `pnpm dev` terminal. |
| Staging | `MESSAGING_MODE=allowlist` with your own number. Make a booking and check the phone. |

Send a template by hand on staging:

```bash
curl -X POST \
  "https://graph.facebook.com/<API_VERSION>/$WHATSAPP_PHONE_NUMBER_ID/messages" \
  -H "Authorization: Bearer $WHATSAPP_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"messaging_product":"whatsapp","to":"<your test number>","type":"template",
       "template":{"name":"doctorqr_visit_reminder","language":{"code":"en"},
       "components":[{"type":"body","parameters":[
         {"type":"text","text":"Dr. Demo"},{"type":"text","text":"10:30 to 10:50 am"}]},
         {"type":"button","sub_type":"url","index":"0","parameters":[
         {"type":"text","text":"testtoken"}]}]}}'
```

Test the webhook locally with a signed request:

```bash
BODY='{"object":"whatsapp_business_account","entry":[]}'
SIG=$(printf '%s' "$BODY" | openssl dgst -sha256 -hmac "$WHATSAPP_APP_SECRET" | sed 's/^.* //')

curl -i -X POST http://localhost:3000/api/hooks/whatsapp \
  -H "Content-Type: application/json" \
  -H "X-Hub-Signature-256: sha256=$SIG" \
  -d "$BODY"
# Expected: 200. Change one character of the signature: expected 401.
```

Staging checklist before launch (PLAN M5):

- [ ] Confirmation, reschedule, reminder and cancellation each arrive, in English, Hindi and Urdu
- [ ] The link button opens the right booking
- [ ] A sign-in code arrives and works
- [ ] The message row moves from `pending` to `sent` to `delivered`
- [ ] A number outside the allowlist receives nothing

## 4. Supabase PostgreSQL

Documentation: `https://supabase.com/docs/guides/database`

### 4.1 Use and setup

All application data. Schema, migrations and rules are in BE Sections 3 to 5.

| Step | Action |
|---|---|
| 1 | Create an account at `https://supabase.com` and two projects: staging and production |
| 2 | Choose the **Mumbai** region for both (ARCH AD-7) |
| 3 | Choose a plan with daily backups and no pausing when idle (ARCH V-3) |
| 4 | Copy the **pooled** connection string to `DATABASE_URL` and the **direct** one to `DATABASE_URL_DIRECT` |
| 5 | Never run migrations by hand. The pipeline applies them (ARCH Section 18). |

### 4.2 Configuration in the app

| Setting | Value | Why |
|---|---|---|
| Driver | `postgres` with Drizzle, in `src/db/client.ts` | ARCH Section 2 |
| App connection | Pooled string | Serverless functions open many short connections |
| Pool size per function | Small, for example 1 to 3 | Many instances share the database's limit |
| Prepared statements | Off for the pooled connection if the pooler runs in transaction mode. **Confirm in current docs.** | Avoids "prepared statement does not exist" |
| Migrations | Direct string, from CI only | The pooler is not suitable for migrations |
| Row Level Security | On for all tables, no policies | A leaked browser-facing key reads nothing |

### 4.3 Limits, cost and failure

| Topic | Note |
|---|---|
| Connections | Each plan has a connection limit. The pooler multiplies what the app can use. |
| Storage and compute | MVP data is small: thousands of rows a day. The smallest paid tier should be enough. **[ID-2]** |
| Backups | Daily, with a restore rehearsed before launch (PLAN T-81) |
| Outage | The app returns `service_unavailable`. Nothing can be booked. There is no fallback, by design: the database is the single source of truth. |
| Retries | None on writes. The browser retries a booking safely with the same `requestKey`. |

### 4.4 Testing

Integration and API tests run against the local instance and a separate test database (BE 15.1, TESTING.md 2.1). Diagnostic queries are in DEBUGGING.md Section 8.6.

## 5. Supabase Auth

Documentation: `https://supabase.com/docs/guides/auth`

Full detail is in AUTHENTICATION.md. This section covers the integration points only.

### 5.1 Use and setup

| Step | Action |
|---|---|
| 1 | In each project's auth settings: phone sign-in **on**, email and social providers **off**, sign-ups **on** |
| 2 | Set the site URL and allowed redirect URLs to that environment's address only |
| 3 | Set code length 6, validity 5 minutes, resend wait 60 seconds, access token lifetime 1 hour, refresh token rotation on (AUTHENTICATION.md 7.1) |
| 4 | Enable the **Send SMS hook** as an HTTPS hook pointing to `https://<your-domain>/api/hooks/auth-sms` |
| 5 | Copy the hook's secret to `AUTH_HOOK_SECRET` |
| 6 | Locally, the same settings go in `supabase/config.toml`, with the hook address `http://host.docker.internal:3000/api/hooks/auth-sms` (SETUP.md 6.3) |

**Confirm setting names in current docs** (ARCH V-1).

### 5.2 How the two integrations connect

```mermaid
sequenceDiagram
    participant A as App (server action)
    participant S as Supabase Auth
    participant H as App hook /api/hooks/auth-sms
    participant W as WhatsApp

    A->>S: Start phone sign-in for +91...
    S->>H: Signed request with phone and code
    H->>H: Verify signature with AUTH_HOOK_SECRET
    H->>W: Authentication template with the code
    W-->>H: Accepted
    H-->>S: 200
    S-->>A: Code sent
```

The app is the "SMS provider" as far as the auth service knows. It simply delivers over WhatsApp instead.

### 5.3 Limits and failure

| Topic | Note |
|---|---|
| Auth service rate limits | The service limits code requests and verifications on its own. Our limits (AUTHENTICATION.md 11.3) apply on top. |
| Cost | Usually counted by monthly active users. A few dozen doctors is far inside any tier. Each code also costs one WhatsApp authentication message. |
| Hook failure | The hook answers `500`, the service reports failure, and the doctor sees "We could not send the code" |
| Auth outage | Doctors cannot sign in. Signed-in sessions keep working until the access token needs refreshing. **Patient booking is unaffected.** |

### 5.4 Testing

- Locally, codes are printed in the terminal. Seeded doctors use fixed test codes (TESTING.md 4.5).
- Checklist: AUTHENTICATION.md Section 13.

## 6. Supabase Storage

Documentation: `https://supabase.com/docs/guides/storage`

### 6.1 Use and setup

Doctor profile photos only (FEATURES.md F-12, BE 10.13).

| Step | Action |
|---|---|
| 1 | In each project, create a bucket named `doctor-photos` and mark it **public** |
| 2 | Set the bucket's file size limit to 1 MB and allowed types to images. Uploads arrive already resized, so anything larger is a mistake. |
| 3 | No browser uploads. Only the server uploads, using `SUPABASE_SECRET_KEY`. |

### 6.2 Configuration and usage

`src/integrations/storage.ts` exposes three functions: `uploadDoctorPhoto(bytes)`, `deleteDoctorPhoto(path)` and `publicPhotoUrl(path)`.

| Topic | Rule |
|---|---|
| Object name | A generated random name with the `.webp` extension. Never the doctor's name or the uploaded file name. |
| Stored in the database | The path only, in `doctors.photo_path` |
| Public address | `{SUPABASE_URL}/storage/v1/object/public/doctor-photos/{path}` |
| Replacing | Upload the new file, save the path, then delete the old file |
| Why public | The photo is shown on the public booking page by design |

### 6.3 Limits and failure

| Topic | Note |
|---|---|
| Size | 400 by 400 images are a few tens of kilobytes. Thousands of doctors fit in the smallest tier. |
| Bandwidth | Photos are small and loaded once per page view |
| Upload failure | `POST /doctor/profile/photo` returns `service_unavailable`. No retry on the server. The doctor tries again. |
| Missing photo | The page shows the doctor's initials (DESIGN.md 5.12) |

### 6.4 Testing

- Tests use a fake storage adapter that keeps files in memory.
- By hand: upload a photo in the profile screen, then open `photoUrl` in a private browser window.

## 7. Supabase Cron

Documentation: `https://supabase.com/docs/guides/cron`

### 7.1 Use and setup

Calls `POST /api/jobs/run` every 5 minutes (API.md 9.4, BE 10.11). The job creates reminders, sends pending messages, anonymizes old bookings and cleans rate-limit counters.

Set up in each project's SQL editor or Cron page. Illustrative. **Confirm in current docs** (ARCH V-5):

```sql
select cron.schedule(
  'doctorqr-run-jobs',
  '*/5 * * * *',
  $$
  select net.http_post(
    url     := 'https://<your-domain>/api/jobs/run',
    headers := jsonb_build_object('Authorization', 'Bearer <CRON_SECRET>'),
    timeout_milliseconds := 30000
  );
  $$
);
```

Notes:

- Keep the secret out of plain SQL where the project offers a secret store for database jobs. **Confirm in current docs.**
- Staging and production each have their own job, address and secret.
- There is no scheduler locally. Trigger the job with `curl` (SETUP.md 9.5).

### 7.2 Limits and failure

| Topic | Note |
|---|---|
| Frequency | Every 5 minutes, so reminders can be up to 5 minutes late |
| Run length | A run should finish well inside the function's time limit. It sends at most 50 messages. |
| Missed runs | Harmless. The next run picks up everything due. |
| Overlapping runs | Safe. Messages are claimed with `FOR UPDATE SKIP LOCKED`. |
| Wrong secret | `401`. Nothing happens. Visible in the scheduler's run history and in app logs. |
| Fallback | If the database scheduler cannot call out, use the hosting provider's scheduler with the same endpoint and secret |

### 7.3 Testing

```bash
# Should return counts
curl -X POST https://<staging-domain>/api/jobs/run \
  -H "Authorization: Bearer $CRON_SECRET"

# Should return 401
curl -i -X POST https://<staging-domain>/api/jobs/run
```

Then check the scheduler's run history shows a `200` every 5 minutes.

## 8. Vercel

Documentation: `https://vercel.com/docs`

### 8.1 Use and setup

Hosting for the single Next.js app, a preview site per pull request, and releases.

| Step | Action |
|---|---|
| 1 | Create an account at `https://vercel.com` and import the repository |
| 2 | Choose a plan that permits commercial use (ARCH V-4) |
| 3 | Set the function region to **Mumbai** |
| 4 | Enter environment variables for Preview and Production (SETUP.md 12.2). Mark secrets as sensitive. |
| 5 | Connect the staging address and the production domain |
| 6 | Confirm each pull request produces a preview site |
| 7 | Production releases require the owner's approval in the pipeline (ARCH AD-3) |

Region setting, in the project's hosting configuration file. **Confirm the current format in docs:**

```json
{ "regions": ["bom1"] }
```

### 8.2 Limits, cost and failure

| Topic | Note |
|---|---|
| Function duration | Each plan caps how long a function may run. The job endpoint is the longest. Keep it well under the cap. |
| Usage-based costs | Function time, bandwidth and build minutes. Status polling is the main driver of requests. **[ID-2]** |
| Cold starts | The first request after idle is slower. Accepted in MVP. |
| Outage | The site is down. No fallback in MVP. |
| Bad release | Roll back to the previous deployment from the dashboard (ARCH 18.2) |

### 8.3 Testing

Every pull request's preview site is the test. Staging smoke tests run after each merge (TESTING.md Section 16).

## 9. Sentry

Documentation: `https://docs.sentry.io/platforms/javascript/guides/nextjs/`

### 9.1 Use and setup

Unexpected errors on staging and production (NFR-14). Not used locally.

| Step | Action |
|---|---|
| 1 | Create an account at `https://sentry.io` and one project for Next.js |
| 2 | Copy the DSN to `SENTRY_DSN` for staging and production |
| 3 | Set the environment name from `APP_ENV` so staging and production are separate |
| 4 | Turn on server-side data scrubbing in the project's security settings |
| 5 | Set up source map upload in the build, using Sentry's Next.js guide |
| 6 | Create an alert: new issue or regression in production, sent to the owner |

### 9.2 Configuration in the app

The settings that matter. **Confirm option names in current docs.**

| Option | Value | Why |
|---|---|---|
| `dsn` | `SENTRY_DSN` | Empty disables Sentry |
| `environment` | `APP_ENV` | Separates staging from production |
| Send default personal data | **Off** | No addresses, cookies or user details |
| Request bodies, cookies, headers | **Not captured** | They can contain names and phone numbers |
| Before-send filter | Drops events for expected `AppError` codes. Removes any remaining request data. | Only unexpected errors are sent (BE 11.2) |
| Tags added | `requestId`, `doctorId`, `route`, `actor` | To find the event from a log line |
| Performance tracing | Off, or a very low sample rate | Keeps cost and the browser bundle small |
| Session replay | **Off. Never enabled.** | Would record personal data (DEBUGGING.md 16.2) |
| Browser SDK on patient pages | Minimal or omitted | Patient pages have a 100 KB JavaScript budget (ARCH 4.2) **[ID-4]** |

### 9.3 Limits, cost and failure

| Topic | Note |
|---|---|
| Event quota | Plans include a monthly number of events. Expected errors are filtered out, so volume should be low. |
| Spike protection | Turn on the provider's spike protection so one bug cannot use the whole quota |
| Sentry is down | The app is unaffected. Errors still appear in hosting logs. |

### 9.4 Testing

- [ ] Trigger a test error on staging. It appears within a minute, with a readable stack trace.
- [ ] The event has `requestId` and no name, phone number, cookie or request body
- [ ] An expected error such as `slot_taken` does **not** appear
- [ ] The alert reaches the owner

## 10. Google Maps (link only)

Documentation: `https://developers.google.com/maps/documentation/urls/get-started`

### 10.1 Use

The "Get directions" button opens the clinic in the patient's maps app (FR-TURN-05). There is **no API call, no key and no cost**.

| Topic | Rule |
|---|---|
| Source | The doctor pastes a Google Maps link during onboarding. It is stored in `clinics.map_url`. |
| Validation | Must be `https`, and the host must be on a short allowlist of Google Maps hosts (BE 12.2) |
| Fallback link | If coordinates are stored but no link, build `https://www.google.com/maps/search/?api=1&query=<latitude>,<longitude>` |
| Opening | A normal link. The phone decides whether to open the app or the browser. |
| Server | Never fetches the link |
| Privacy | The booking page sends a strict referrer policy, so the booking token is not passed to Google |

### 10.2 Testing

- [ ] A pasted share link and a full maps address are both accepted
- [ ] A link to another site, and a `javascript:` link, are refused
- [ ] On an Android phone and an iPhone, the button opens the right place

## 11. GitHub and GitHub Actions

Documentation: `https://docs.github.com/actions`

| Topic | Setup |
|---|---|
| Repository | Private. `main` protected: pull request and passing checks required (SETUP.md 3.7). |
| CI | The workflow in TESTING.md Section 16 |
| Secrets | Staging and production `DATABASE_URL_DIRECT`, used only by the migration step. Sentry build token. Nothing else. |
| Environments | A `production` environment with the owner as required reviewer (ARCH AD-3) |
| Secret scanning and dependency alerts | On |
| Cost | Private repositories have a monthly allowance of CI minutes. Keep the pull request pipeline under about 10 minutes. |
| WhatsApp credentials | **Never** stored in CI. Tests use the fake provider. |

## 12. Cross-cutting rules

### 12.1 Error handling, retries and fallbacks at a glance

| Service | Timeout | Retry | If it stays down |
|---|---|---|---|
| WhatsApp | 10 seconds | Outbox: 1, 5, 15, 60 minutes, then failed | Bookings unaffected. Page asks the patient to save the link. |
| PostgreSQL | Driver default, with a statement timeout | None on writes. Browser retries bookings with the same key. | `service_unavailable`. No booking possible. |
| Auth | SDK default | None | Doctors cannot sign in. Patients unaffected. |
| Storage | 10 seconds | None. The doctor retries. | Initials shown instead of a photo |
| Cron | 30 seconds | Next run in 5 minutes | Reminders late. Switch scheduler if persistent. |
| Sentry | SDK default | SDK handles it | Hosting logs still have errors |

General rules:

- **An outside service never blocks a patient's booking.** Anything slow happens after the response.
- No provider call is made inside a database transaction (BE 8.1).
- Retries are spaced and capped. Nothing retries in a tight loop.
- Every retried operation is safe to repeat: unique `dedupe_key`, unique `request_key`, repeat-safe webhook handling.
- Provider error text is never shown to users and never stored where it could hold personal data.

### 12.2 Security practices

| Area | Practice |
|---|---|
| Secret storage | Hosting dashboard and local `.env` files only. Never in the repository, documents, issues, chats or agent prompts. |
| Validation | `src/lib/env.ts` checks every variable at start |
| Server only | No secret, and no provider SDK holding a secret, reaches browser code. The build fails if it does. |
| Per environment | Every secret differs between local, staging and production |
| Least privilege | WhatsApp token: messaging permission only. Storage: server-side uploads only. CI: only the secrets its steps need. |
| Rotation | Rotate the WhatsApp token, `CRON_SECRET`, `AUTH_HOOK_SECRET` and Supabase secret key at least yearly, and at once if exposed or when someone with access leaves **[ID-5]** |
| Inbound calls | Every hook and job request is verified by signature or secret before its body is read |
| Outbound data | Send only what the message needs: phone, doctor name, date, time, token |
| Logs | No phone numbers, tokens, codes or provider message text |
| Agents | No development agent or MCP server ever holds a production credential or the WhatsApp token (AGENTS.md 9.1) |
| Provider accounts | Two-factor sign-in on every provider account. More than one admin on the Meta Business account, so access is not lost with one phone. |
| Leaked secret | Revoke at the provider first, then replace the variable, then redeploy, then review logs for misuse |

### 12.3 Monitoring and logging

| What | Where | How often |
|---|---|---|
| Message outcomes | `messages` table: status, attempts, `last_error` | Daily during the pilot |
| Failed messages | Admin screen A-1 (`GET /admin/messages`) | Daily |
| Job health | One summary log line per run. Scheduler run history. | Daily, and when reminders are reported late |
| Template status and quality rating | WhatsApp provider dashboard | Weekly |
| Messaging limit and spend | WhatsApp provider dashboard | Weekly |
| Unexpected errors | Sentry alerts | As they arrive |
| Database connections, size, slow queries | Supabase dashboard | Weekly |
| Function usage and errors | Hosting dashboard | Weekly |
| Uptime of the booking page | An external uptime check (PLAN T-75) | Continuous |
| Monthly cost per provider | Each provider's billing page | Monthly |

Useful queries are in DEBUGGING.md Section 8.6. Each outbound call logs its duration and outcome code, with no personal data.

### 12.4 Cost summary

No prices are quoted here because they change. Fill this in at setup. **[ID-2]**

| Service | What drives the cost | Expected at pilot scale | Monthly estimate |
|---|---|---|---|
| WhatsApp | Messages sent, by category | About 300 a day | To fill in |
| Supabase | Plan tier, database size, compute | Smallest paid tier | To fill in |
| Vercel | Plan tier, function time, bandwidth | Smallest commercial tier | To fill in |
| Sentry | Events per month | Free or smallest tier | To fill in |
| Domain | Yearly fee | One domain | To fill in |
| Google Maps | Nothing | Zero | 0 |
| GitHub | CI minutes beyond the allowance | Within allowance | To fill in |

Set a billing alert at each provider that offers one.

## 13. Adding a new integration

A new integration is a new dependency and a new place where data leaves the product. It needs the owner's approval (AGENTS.md Section 12).

### 13.1 Before proposing

| Question | Needed answer |
|---|---|
| Which PRD requirement needs it? | A specific one, in scope |
| Can something already integrated do it? | If yes, do not add a service |
| What data leaves the product? | Listed field by field |
| Does any of it identify a patient? | If yes, a privacy review first (PRD D-9) |
| What happens when it is down? | A defined fallback that never blocks booking |
| What does it cost at pilot and at 50 doctors? | A rough figure |
| Where is the data stored? | Region noted (ARCH AD-7) |

### 13.2 Steps

1. Record the approval in `docs/DECISIONS.md`.
2. Define an **interface** in `src/integrations/<name>/` with only the operations the product needs.
3. Write the **fake** first, and tests against it.
4. Write the real adapter. Set a timeout on every call.
5. Add variables to `src/lib/env.ts`, `.env.example`, SETUP.md Sections 5 and 12, and Section 2 of this file.
6. Map provider errors to the product's error codes. Store codes, not messages.
7. Decide retry and fallback. Add a row to Section 12.1.
8. Verify any inbound call by signature or secret.
9. Add a row to the monitoring and cost tables.
10. Update ARCH Section 12 and this file in the same change.
11. Test on staging with real credentials before production.

### 13.3 Integrations planned later

| Integration | PRD stage | Notes |
|---|---|---|
| SMS fallback | Next | A second `MessagingProvider`. Needs telecom sender and template registration in India. |
| OTP at booking | Next | Reuses the WhatsApp authentication template |
| UPI and card payments | Later | A payment provider behind its own interface. Brings financial and compliance duties. |
| Calendar sync | Later | Doctor's calendar. Needs the doctor's consent and token storage. |
| Google reviews link | Later | A link only |
| National health ID systems | Later | Check current requirements first (PRD Section 9) |
| Labs and pharmacies | Later | Partner-specific |
| Travel-time estimates for "leave now" alerts | Next | Would need a paid maps API and a key |

## 14. Troubleshooting

The full guide is DEBUGGING.md Section 10. The most common problems:

| Problem | Likely cause | Solution |
|---|---|---|
| No WhatsApp messages on staging | `MESSAGING_MODE` is `log`, or the number is not on the allowlist | Set `allowlist` and add the number |
| Every send fails with an authentication error | Access token expired or revoked, or a short-lived user token was used | Generate a system user token and update the variable |
| "Template does not exist" | Name or language differs from the approved template | Compare `templates.ts` with the provider dashboard |
| Parameter count error | The values sent do not match the template's placeholders | Compare with the approved body and button |
| One language fails | That language's template is still in review | Wait for approval, or fix and resubmit |
| Sends rejected for volume | The daily unique-recipient limit was reached | Check the limit and verification status |
| Template paused | Low quality rating | Review wording and frequency |
| Messages stay at `sent` | Webhook not arriving or failing the signature check | Check the subscription, the address and `WHATSAPP_APP_SECRET`. The signature is over the raw body. |
| Webhook cannot be verified | Verify token mismatch, or the address is not reachable over HTTPS | Match the token. Open the address in a browser. |
| No sign-in code on staging | Hook address or secret wrong, or the authentication template is not approved | Check auth service logs for the hook call and its response |
| `too many clients` | The app uses the direct database URL | Use the pooled string for `DATABASE_URL` |
| "prepared statement does not exist" | Pooler in transaction mode | Turn off prepared statements for the pooled connection |
| Staging database stops after idle days | The project paused | Use a plan that does not pause |
| Photo upload fails | Bucket missing or not public, or wrong secret key | Create `doctor-photos` as public. Check `SUPABASE_SECRET_KEY`. |
| Reminders never arrive | The scheduled job is not running, or sends the wrong secret | Check run history. Call the endpoint by hand. |
| Deployment fails at start | A variable is missing in that environment | Compare with SETUP.md 12.2 |
| No Sentry events | `SENTRY_DSN` not set, or the error was an expected one | Only unexpected errors are sent |
| Sentry stack traces unreadable | Source maps not uploaded | Check the build step and its token |
| Directions open the wrong place | The stored link is wrong | The doctor pastes a new link in Profile |

Where to look for help:

| Service | Resource |
|---|---|
| WhatsApp | `https://developers.facebook.com/docs/whatsapp` for the API, error codes and templates. The Meta Business help center for verification. |
| Supabase | `https://supabase.com/docs`, and the project's own logs pages |
| Vercel | `https://vercel.com/docs`, and the deployment's build and runtime logs |
| Sentry | `https://docs.sentry.io` |
| Status pages | Each provider publishes one. Check it before debugging your own code during an outage. |

## 15. Decisions requiring approval

| ID | Decision | Recommendation |
|---|---|---|
| ID-1 | Separate WhatsApp sending numbers for staging and production | Approve |
| ID-2 | Budget for provider costs, filled in from current pricing at setup (Section 12.4) | Fill in and approve before the pilot |
| ID-3 | Sends that fail for a permanent reason (missing template, wrong parameters, invalid number) are marked failed at once, without retries. BE Section 10.11 currently retries every failure. | Approve, and update BE Section 10.11 |
| ID-4 | Keep Sentry's browser SDK off patient pages, or minimal, to protect the JavaScript budget. Server-side errors are still captured. | Approve |
| ID-5 | Rotate integration secrets at least yearly and whenever someone with access leaves | Approve |

---

*End of INTEGRATIONS.md. When a provider changes an API, a limit or a price that affects this guide, update it in the same change as the fix.*