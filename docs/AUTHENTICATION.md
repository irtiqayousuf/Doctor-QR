# AUTHENTICATION.md: Doctor QR

| | |
|---|---|
| Product | Doctor QR (working name) |
| Document | Implementation guide for authentication, authorization and account management |
| Depends on | PRD.md, DESIGN.md, ARCHITECTURE.md, BACKEND.md, API.md, AGENTS.md, PLAN.md, SETUP.md, FEATURES.md (all v0.1) |
| Version | 0.1 (draft) |
| Date | 2 December 2026 |

**How to read this document**

- "ARCH" is ARCHITECTURE.md and "BE" is BACKEND.md. This guide details ARCH Section 10, API.md Section 3 and FEATURES.md F-07. It is built in PLAN tasks T-40, T-41 and T-64.
- DATABASE.md did not exist when this was written. Tables are defined in BE Section 3.
- **[AUTH DECISION AU-n]** marks a choice that needs the owner's approval. **Confirm in current docs** marks a provider setting whose name or default may have changed.
- Several items in a typical authentication guide **do not apply to this product**. Section 2 lists them and what replaces each, so nobody builds them by mistake.

---

## 1. Overview

### 1.1 The approach in one paragraph

Doctors and the admin sign in with a **phone number and a one-time code**. The code is created and checked by **Supabase Auth** and delivered over **WhatsApp**. A successful sign-in creates a **session held in secure cookies**. Patients have **no account**: each booking has a private, unguessable link. There are no passwords anywhere in the product.

### 1.2 Who authenticates how

| Actor | Method | Credential | Where it is checked |
|---|---|---|---|
| Patient | None | The `bookingToken` in the booking link | Looked up on each request |
| Doctor | Phone number and one-time code | Session cookies | Middleware, route wrapper, services |
| Admin | Same as doctor | Session cookies, plus role `admin` | Same, plus a role check |
| Auth provider calling the app | Signed request | `AUTH_HOOK_SECRET` | `/api/hooks/auth-sms` |
| WhatsApp calling the app | Signed request | `WHATSAPP_APP_SECRET` | `/api/hooks/whatsapp` |
| Scheduler calling the app | Bearer secret | `CRON_SECRET` | `/api/jobs/run` |

### 1.3 Why this approach

| Choice | Reason |
|---|---|
| Phone and code, not passwords | Doctors work on phones and forget passwords. Nothing to store, leak or reset (PRD D-3, ARCH AD-2). |
| WhatsApp delivery, not SMS | SMS needs telecom sender registration, which is outside MVP. WhatsApp is already integrated for patient messages. |
| A managed auth service | Code generation, verification, rate limits and session rotation are easy to get wrong. None of it is written by hand. |
| Cookie sessions, not tokens in browser storage | Cookies marked `HttpOnly` cannot be read by scripts, which removes a whole class of token theft |
| No patient accounts | PRD requires booking in three taps with no sign-up (FR-BOOK-07) |

### 1.4 Session model

The session is a pair of tokens issued by Supabase Auth and stored in cookies:

- A short-lived **access token** (a signed JWT) that proves who the user is.
- A long-lived **refresh token** that gets a new access token when the old one expires.

The application never handles these tokens directly. The auth SDK reads and writes them through the cookie helpers in `src/auth`.

## 2. What does not apply, and what replaces it

| Common feature | In this product | What replaces it |
|---|---|---|
| Passwords and password hashing | **Not used.** No password is ever collected or stored. | One-time codes |
| Password reset | **Not needed.** | Every sign-in is already a fresh code. A doctor who loses access to their number follows Section 10.3. |
| Change password | **Not needed.** | Nothing |
| Email verification | **Not used.** No email address is collected. | Entering the code proves control of the phone number. Email applies only in the fallback (Section 14). |
| Separate registration form | **Not used.** | The first successful sign-in creates the account (Section 5) |
| Social login (Google, GitHub and others) | **Not used in MVP.** Doctors in small clinics are identified by phone number, and adding providers adds screens and edge cases with no benefit for the pilot. | Could be added later through the same auth service |
| Roles such as student or pro user | **Not used.** | Roles are `doctor` and `admin` only (Section 3) |
| Paid-plan gating | **Not used in MVP.** All doctors are on the free plan (PRD D-7). | Nothing |
| Multi-factor authentication | **Not in MVP.** A one-time code to a phone is a single factor. | See AU-4 for the admin account |

## 3. Roles and permissions

### 3.1 Roles

| Role | Stored in | How it is assigned |
|---|---|---|
| Patient | Nowhere. Not a user. | Not applicable |
| `doctor` | `app_users.role` | Automatically at first sign-in |
| `admin` | `app_users.role` | By hand, with one reviewed SQL statement (BE Section 6). There is no screen or endpoint that grants it. |

The role lives in the app's own table, not in the auth provider's token, so that `receptionist` can be added later without changing the model (ARCH 10.3).

### 3.2 Doctor states

A doctor's `approval_status` also affects what works. It is not a role.

| Status | Can sign in | Doctor screens | Public booking page |
|---|---|---|---|
| `draft` | Yes | Onboarding | Unavailable |
| `pending` | Yes | All, with the "not live yet" banner | Unavailable |
| `approved` | Yes | All | Live |
| `suspended` | Yes | All, with a "suspended" banner | Unavailable |

### 3.3 Permission matrix

| Capability | Patient with link | Doctor | Admin |
|---|---|---|---|
| View a doctor's public booking page | Yes | Yes | Yes |
| Create a booking | Yes | No | No |
| View, reschedule or cancel **that one** booking | Yes | No | No |
| View own queue and bookings | No | Yes | No |
| Mark visits, add emergencies | No | Yes | No |
| Edit own schedule, limits, time off | No | Yes | No |
| Edit own profile, download own QR | No | Yes | No |
| View another doctor's data | No | **No** | No |
| List doctors, approve, suspend | No | No | Yes |
| View failed messages (no personal data) | No | No | Yes |
| View patient names or phone numbers | No | Own patients only | **No** |
| Grant the admin role | No | No | No (done in the database) |

## 4. Files and responsibilities

| File | Responsibility |
|---|---|
| `src/auth/supabase.ts` | Creates the server-side auth client bound to the request's cookies. Sets cookie options. **Server only.** |
| `src/auth/session.ts` | `getSession`, `requireDoctor`, `requireAdmin` |
| `src/auth/ensure-user.ts` | Creates `app_users`, `doctors` and default `daily_limits` rows at first sign-in |
| `src/app/doctor/sign-in/page.tsx` | D-1 screen: phone step, then code step |
| `src/app/doctor/sign-in/actions.ts` | Server actions: `requestCode`, `verifyCode`, `signOut` |
| `src/middleware.ts` | Refreshes the session and redirects unauthenticated visitors |
| `src/lib/api.ts` | The route wrapper: access level check and origin check for every API route |
| `src/app/api/hooks/auth-sms/route.ts` | Receives the code from the auth provider and sends it on WhatsApp |
| `src/services/messaging.ts` | `sendSignInCode` |

### 4.1 Auth calls happen on the server only

**[AU-1]** The auth SDK is used **only in server code**: server actions, middleware and route handlers. No auth client is created in the browser.

Why: this lets the cookie helper mark session cookies `HttpOnly`, as ARCH 10.2 and API.md 3.2 require. An auth client in the browser would need script-readable cookies.

This sharpens FEATURES.md F-07, which says the sign-in screen "calls the auth SDK". It does so **through server actions**. FEATURES.md should be updated to say this. **Confirm in current docs** that the server client accepts custom cookie options.

## 5. Registration flow

There is no registration form. **The first successful sign-in is the registration.**

```mermaid
sequenceDiagram
    participant D as Doctor's browser
    participant A as App server
    participant S as Supabase Auth
    participant W as WhatsApp

    D->>A: requestCode(phone)
    A->>A: Validate, normalize, rate limit
    A->>S: Start phone sign-in (create user if new)
    S->>A: POST /api/hooks/auth-sms (phone, code)
    A->>A: Verify hook signature
    A->>W: Send authentication template with code
    W-->>D: Code arrives on WhatsApp
    D->>A: verifyCode(phone, code)
    A->>S: Verify code
    S-->>A: Session (access and refresh tokens)
    A->>A: Set session cookies
    A->>A: ensureUser: create account rows if missing
    A-->>D: Redirect to /doctor/setup
```

### 5.1 Steps

| Step | What happens | Where |
|---|---|---|
| 1 | Doctor opens `/doctor/sign-in` and enters a phone number | D-1 |
| 2 | `requestCode` validates and normalizes the number to `+91XXXXXXXXXX`, applies rate limits, and asks the auth service to start a phone sign-in | `actions.ts` |
| 3 | The auth service creates the user if the number is new, generates a code, and calls the hook | Supabase Auth |
| 4 | The hook verifies the signature and sends the code on WhatsApp. In `log` mode it prints the code instead. | `hooks/auth-sms` |
| 5 | Doctor enters the code. `verifyCode` checks it with the auth service. | `actions.ts` |
| 6 | Session cookies are set | `src/auth/supabase.ts` |
| 7 | `ensureUser` inserts `app_users` (role `doctor`), a `doctors` row (status `draft`, new `doctor_code`, `onboarding_step` 1), and seven `daily_limits` rows. Uses insert-if-missing so two fast requests cannot create duplicates. | `ensure-user.ts` |
| 8 | Redirect to `/doctor/setup` | Sign-in page |

After onboarding the doctor submits for approval, and the admin approves (FEATURES.md F-12, F-15). **Approval, not registration, is what makes a doctor public.**

### 5.2 Open sign-up

**[AU-2]** Anyone with an Indian mobile number can start a sign-in and create a draft account. This is acceptable because a draft account can do nothing public until an admin approves it (PRD D-6).

The cost is that each attempt sends a WhatsApp message, which is paid for and could be aimed at someone else's number. The limits in Section 11.3 control this. If abuse appears during the pilot, switch to invite-only sign-up, which needs a small schema addition.

## 6. Sign-in flow

Returning doctors follow the same steps 1 to 6 as registration. `ensureUser` finds the existing rows and does nothing.

### 6.1 Where the doctor lands

| Condition | Destination |
|---|---|
| A valid `next` path was given | That path (Section 8.3) |
| `onboarding_step` is below 6 | `/doctor/setup` |
| Role is `admin` | `/admin/doctors` |
| Otherwise | `/doctor/today` |

### 6.2 Server action: `requestCode`

Input:

```json
{ "phone": "98765 43210" }
```

Result on success:

```json
{ "ok": true, "phone": "+919876543210", "resendAfterSeconds": 60 }
```

Result on failure:

```json
{ "ok": false, "code": "rate_limited", "retryAfterSeconds": 540 }
```

| Failure code | Meaning | Screen behavior |
|---|---|---|
| `invalid_phone` | Not a valid Indian mobile number | Message under the field |
| `rate_limited` | Too many requests for this number or network | Show the wait time |
| `delivery_failed` | The code could not be sent | "We could not send the code. Try again." |

The success result is **the same whether or not the number already has an account**, so the screen never reveals who is registered.

### 6.3 Server action: `verifyCode`

Input:

```json
{ "phone": "+919876543210", "code": "482913" }
```

Result on success:

```json
{ "ok": true, "redirectTo": "/doctor/today" }
```

Result on failure:

```json
{ "ok": false, "code": "code_invalid" }
```

| Failure code | Meaning | Screen behavior |
|---|---|---|
| `code_invalid` | Wrong code | "That code is not right. Check and try again." |
| `code_expired` | Older than the validity period | "That code has expired." with a resend button |
| `rate_limited` | Too many wrong attempts | Show the wait time |

On success the session cookies are set in the same response. The action returns no token to the browser.

### 6.4 The code delivery hook

`POST /api/hooks/auth-sms` (API.md 9.3). The body format is defined by the auth provider. An illustrative shape, to be **confirmed in current docs** (ARCH V-1):

```json
{
  "user": { "id": "0b6f4a0e-...", "phone": "919876543210" },
  "sms": { "otp": "482913" }
}
```

Handling:

1. Verify the request signature with `AUTH_HOOK_SECRET` before reading the body. Invalid: `401`.
2. Call `sendSignInCode(phone, code)`, which sends the WhatsApp authentication template.
3. Answer `200`. If sending failed, answer `500` so the auth service reports the failure to the doctor.
4. **Never store or log the code or the phone number.**

### 6.5 Sign-in screen behavior (D-1)

From DESIGN.md Section 13.2: one field and one primary button per step, nothing else.

| Step | Details |
|---|---|
| Phone | `+91` prefix shown, numeric keypad, button "Send code" |
| Code | Six-digit field with the one-time-code autofill hint, numeric keypad, button "Sign in". A "Send a new code" link becomes active after 60 seconds. A "Change number" link returns to the phone step. |

### 6.6 Sign out

`signOut` ends the session with the auth service, which revokes the refresh token, clears the cookies, and redirects to `/doctor/sign-in`. It is reached from Profile (D-8).

## 7. Token and session management

### 7.1 Settings

**[AU-3]** These are the intended values. They are set in the auth service's configuration, locally in `supabase/config.toml` and in the dashboard for staging and production. **Confirm setting names and plan availability in current docs.**

| Setting | Value | Reason |
|---|---|---|
| Code length | 6 digits | Standard, fits the autofill field |
| Code validity | 5 minutes | Long enough for a slow WhatsApp delivery |
| Wait before resending | 60 seconds | Limits message cost |
| Access token lifetime | 1 hour | Short enough to limit damage if one leaks |
| Refresh token rotation | On, with reuse detection | A stolen refresh token stops working once the real one is used |
| Session ends after no use | 30 days | A doctor's phone stays signed in between working days |
| Phone confirmation | Required | Entering the code is the confirmation |
| Sign-ups | Allowed (AU-2) | First sign-in creates the account |

### 7.2 Storage

| Topic | Rule |
|---|---|
| Where tokens live | Cookies only. Never `localStorage`, `sessionStorage` or a JavaScript variable. |
| Cookie flags | `HttpOnly`, `Secure` (staging and production), `SameSite=Lax`, `Path=/` |
| Locally | `Secure` is off, because local development runs on plain HTTP |
| In API responses | Tokens are never returned in a response body |
| In logs | Tokens and cookies are never logged. Sentry is configured to drop cookies and headers (BE 11.2). |

### 7.3 Refresh

- Middleware runs on every request to `/doctor/*`, `/admin/*` and `/api/v1/doctor/*`, `/api/v1/admin/*`. It asks the auth client for the current user, which refreshes an expired access token using the refresh token and writes new cookies.
- If the refresh token is invalid or expired, the session is cleared and the visitor is treated as signed out.
- Refresh is invisible to the user.

### 7.4 Validating the session on the server

Every protected request **verifies** the session with the auth service's validating method. It never trusts the cookie's contents by merely decoding them. **Confirm in current docs** which SDK method validates the token and which only reads the cookie, and use the validating one in `getSession`.

### 7.5 Ending sessions

| Situation | Action |
|---|---|
| Doctor signs out | That session ends on that device |
| Doctor's phone is lost or stolen | The admin signs the user out of all sessions from the auth service's dashboard (Section 10.4) |
| Doctor is suspended | Sessions stay valid. The doctor can sign in and sees the suspended banner. The public page is closed by the status check, not by the session. |
| Account is deleted | All sessions are revoked as part of deletion (Section 10.5) |

## 8. Protected routes and middleware

Protection is applied in **three layers**. Each layer assumes the one before it might have failed.

```mermaid
flowchart TD
    R["Incoming request"] --> M{"Middleware:<br/>protected path?"}
    M -- No --> PUB["Public page or<br/>public API"]
    M -- Yes --> S{"Valid session?"}
    S -- No, page --> L["Redirect to<br/>/doctor/sign-in?next=..."]
    S -- No, API --> E401["401 not_signed_in"]
    S -- Yes --> W{"Route wrapper:<br/>role allowed?"}
    W -- No --> E403["403 not_allowed"]
    W -- Yes --> O{"State-changing?<br/>Origin matches?"}
    O -- No --> E403
    O -- Yes --> SV{"Service: does the<br/>record belong to<br/>this doctor?"}
    SV -- No --> E404["404 booking_not_found"]
    SV -- Yes --> OK["Carry out the action"]
```

### 8.1 Layer 1: middleware (`src/middleware.ts`)

| Path | Rule |
|---|---|
| `/doctor/sign-in` | Public. A signed-in visitor is redirected to their landing page. |
| `/doctor/*` | Session required. Otherwise redirect to sign-in with `next`. |
| `/admin/*` | Session required. Otherwise redirect to sign-in. |
| `/api/v1/doctor/*`, `/api/v1/admin/*` | Session refreshed here. The wrapper returns `401` if there is none. |
| Everything else | Not touched |

Middleware checks **only that a session exists**. It does not check roles, because it must stay fast and must never be the only gate.

### 8.2 Layer 2: the route wrapper and page guards

**API routes** declare an access level, and the wrapper in `src/lib/api.ts` enforces it (BE 8.5):

| Access level | Check |
|---|---|
| `public` | None. Rate limited. |
| `token` | Booking token format. Rate limited. |
| `doctor` | `requireDoctor()`: valid session and an `app_users` row. Returns the doctor's ID. |
| `admin` | `requireAdmin()`: valid session and role `admin` |
| `hook` | Signature or secret |
| `job` | `CRON_SECRET` |

**Pages** under `/doctor` and `/admin` call the same `requireDoctor()` or `requireAdmin()` at the top of the server component or layout. A page never relies on middleware alone.

| File | Guard |
|---|---|
| `src/app/doctor/layout.tsx` | `requireDoctor()`. Also sends a doctor with `onboarding_step` below 6 to `/doctor/setup`. |
| `src/app/admin/layout.tsx` | `requireAdmin()`. A doctor who opens `/admin` sees the not-found page, not an "access denied" page. |

### 8.3 Safe redirects

The `next` parameter is used only if it is a path on this site: it must start with a single `/`, must not start with `//`, and must not contain a scheme or host. Anything else is ignored. This prevents a sign-in link from being used to send a doctor to another website.

### 8.4 Frontend behavior

- Browser components never decide access. They show what the server sends.
- Any API response of `401` sends the browser to `/doctor/sign-in` with the current path as `next`.
- A `403` shows the not-found page.
- Navigation items are not hidden as a security measure. The doctor shell simply has no admin links.

## 9. Role-based access control

### 9.1 The three questions

Every protected action answers these in order:

| Question | Answered by | Failure |
|---|---|---|
| **Who is this?** | Session, verified with the auth service | `401 not_signed_in` |
| **What role do they have?** | `app_users.role`, read from the database on each request | `403 not_allowed` |
| **Is this record theirs?** | The query itself, filtered by doctor ID | `404`, as if it did not exist |

### 9.2 Implementation rules

1. **Identity comes from the session.** No endpoint accepts a doctor ID, user ID or role in the request. `requireDoctor()` returns the doctor ID, and the route passes it to the service.
2. **Ownership is enforced in the query.** Query functions for doctor data take `doctorId` as a required argument and include it in the `WHERE` clause. A booking is loaded by ID **and** doctor ID together.
3. **Other doctors' records return `404`.** The response never confirms that a record exists (API.md 3.3).
4. **Roles are read fresh.** The role is looked up for each request, so a role change takes effect at once without waiting for a token to expire.
5. **Admin is narrow.** Admin endpoints return doctor profiles and message metadata only. No admin endpoint returns patient data.
6. **The database is the backstop.** Row Level Security is on for every table with no policies, so a leaked browser-facing key can read nothing (ARCH 9.1).

### 9.3 Guard functions (`src/auth/session.ts`)

| Function | Returns | Throws |
|---|---|---|
| `getSession()` | The verified user and their `app_users` row, or nothing | Never |
| `requireDoctor()` | `{ userId, doctorId, approvalStatus, onboardingStep }` | `not_signed_in` |
| `requireAdmin()` | `{ userId }` | `not_signed_in`, or `not_allowed` if the role is not `admin` |

An admin is not automatically a doctor. If the owner also practises, they use a separate number for each.

### 9.4 Patient access by booking token

The booking token is a **capability**: holding it is the permission.

| Rule | Detail |
|---|---|
| Format | 32 random URL-safe characters, generated with a cryptographic random source (`src/lib/ids.ts`) |
| Grants | Read, reschedule and cancel **that one booking** |
| Never grants | Access to any other booking, to the doctor's queue, or to the patient's phone number |
| Delivered | Only in the response to the booking request and in the WhatsApp message to the patient's number |
| Protected by | Rate limits per token, a strict referrer policy on booking pages, no logging of tokens, no indexing by search engines |
| Lifetime | Valid while the booking exists. Actions stop when the slot starts (`canChange`). |

### 9.5 Adding a role later

To add `receptionist` (PRD "Next"): add the value to the `CHECK` constraint on `app_users.role`, add a table linking staff users to a doctor, add `requireStaff()`, and decide per endpoint which roles are allowed. No change to sessions or sign-in is needed.

## 10. Account management

### 10.1 Profile

| Action | Endpoint | Notes |
|---|---|---|
| View profile | `GET /api/v1/doctor/profile` | API.md 7.1 |
| Update name, speciality, registration number, clinic details, emergency contacts | `PATCH /api/v1/doctor/profile` | API.md 7.2 |
| Upload photo | `POST /api/v1/doctor/profile/photo` | API.md 7.3 |

Fields a doctor **cannot** change: `doctor_code`, `approval_status`, `role` and the sign-in phone number.

**[AU-5]** Changing the registration number after approval does not trigger re-approval in MVP. The admin can review changes during the pilot.

### 10.2 Changing the sign-in phone number

**[AU-6]** Not self-service in MVP. The doctor contacts the owner, who confirms identity by other means and updates the number in the auth service's dashboard and in `app_users.phone`.

A self-service flow would need codes sent to both the old and new numbers. It is left out to keep MVP small.

### 10.3 Lost access to the phone number

This replaces "password reset".

1. The doctor contacts the owner.
2. The owner confirms identity outside the product, for example by a call to the clinic and the registration number.
3. The owner updates the sign-in number as in 10.2 and signs the user out of all sessions.
4. The doctor signs in with the new number.

### 10.4 Lost or stolen device

1. The doctor contacts the owner.
2. The owner signs the user out of all sessions from the auth service's dashboard.
3. The doctor signs in again on a new device. No data is lost, because nothing is stored on the device.

### 10.5 Deactivation and deletion

| Action | Who | What happens |
|---|---|---|
| **Suspend** (deactivate) | Admin, from A-1 | `approval_status` becomes `suspended`. The public page closes at once. Existing bookings are not cancelled (BE BD-4). Reversible by approving again. |
| **Pause bookings** | Doctor | Not an account action. The doctor closes days in Time off, or sets limits to 0. |
| **Delete account** | Admin, by hand, on the doctor's request | See below |

**[AU-7]** Account deletion is manual in MVP (PRD Section 12: deletion requests are handled by the admin). The steps, in order:

1. Confirm the request with the doctor.
2. Suspend the doctor, so no new bookings arrive.
3. Close all future days with the doctor's agreement, so patients with bookings are told.
4. Sign the user out of all sessions.
5. Delete the user from the auth service.
6. Remove personal fields from `doctors`, `clinics` and `emergency_contacts`, and delete the photo from storage.
7. Anonymize the doctor's bookings as in the retention job (BE 10.11).
8. Record the date of deletion.

The exact data to remove and keep must be confirmed in the legal review (PRD D-9). A self-service deletion screen is PRD "Later".

**Patients** have no account to delete. A patient's request to remove their data is handled by the admin by phone number, using the same anonymization.

## 11. Security practices

### 11.1 Summary

| Area | Practice |
|---|---|
| Passwords | None exist, so there is nothing to hash, leak or reuse |
| One-time codes | Generated, stored and verified only by the auth service. Never stored, logged or returned by this app. |
| Transport | HTTPS only in staging and production, with strict transport security |
| Session cookies | `HttpOnly`, `Secure`, `SameSite=Lax` |
| Token verification | Verified with the auth service on every protected request |
| Refresh tokens | Rotated on use, with reuse detection |
| Cross-site request forgery | Section 11.2 |
| Rate limiting | Section 11.3 |
| Account enumeration | The sign-in screen answers the same way for known and unknown numbers |
| Open redirects | `next` accepted only as an internal path (8.3) |
| Authorization | Three layers. Identity from the session only. Ownership in the query. |
| Secrets | Server-only, validated at start-up, different in every environment (SETUP 12.2) |
| Browser bundle | No secret and no auth client reaches the browser (AU-1). The build fails if `src/auth` or `src/lib/env.ts` is imported from browser code. |
| Hooks | Signature checked on the raw body, compared in constant time, before parsing |
| Logs | No phone numbers, codes, tokens or cookies (BE 11.2) |
| Search engines | Sign-in, doctor, admin and booking status pages are marked not to be indexed |
| Clickjacking | Pages cannot be framed by other sites |
| Dependencies | Auth-related packages are kept current. Vulnerability alerts are on. |

### 11.2 Cross-site request forgery

| Defence | Detail |
|---|---|
| `SameSite=Lax` cookies | The browser does not send session cookies on cross-site `POST`, `PUT`, `PATCH` or `DELETE` requests |
| Origin check | The route wrapper rejects any state-changing doctor or admin request whose `Origin` is not the app's own (API.md 3.4) |
| JSON only | State-changing endpoints accept `application/json` only, which a plain cross-site form cannot send |
| No state change on `GET` | Every `GET` is read-only |
| Server actions | Used for sign-in and sign-out. The framework checks the origin of server action requests. **Confirm in current docs.** |
| No cross-origin access | The API sends no CORS headers |

### 11.3 Rate limits for authentication

**[AU-8]** Starting values, to be reviewed after the pilot. The auth service applies its own limits as well, and the stricter one wins.

| Action | Limit | Counted by |
|---|---|---|
| Request a code | 1 per 60 seconds | Phone number |
| Request a code | 5 per hour | Phone number |
| Request a code | 10 per hour | Network address |
| Verify a code | 5 wrong attempts per code, then a new code is needed | Phone number |
| Verify a code | 20 attempts per hour | Network address |

If code requests are abused despite these limits, turn on the auth service's CAPTCHA option for the sign-in screen.

### 11.4 Shared clinic devices

In MVP, reception staff use the doctor's login (PRD A-2). This means:

- Anyone at the reception device can do everything the doctor can, including editing the schedule.
- Doctors should be told this at onboarding, and advised to sign in on the clinic device themselves.
- The proper fix is the receptionist role (PRD "Next").

### 11.5 The admin account

**[AU-4]** The admin account can make any profile public. Recommendations:

- Use a phone number that is used for nothing else.
- Keep a device lock on the phone that receives its codes.
- Turn on multi-factor authentication for the admin user if the auth service plan supports it.
- Review the list of users with role `admin` before launch. There should be exactly one or two.

## 12. Environment variables and configuration

### 12.1 Variables used by authentication

From SETUP.md Section 5 and BE Section 14. No new variables are introduced here.

| Variable | Used for | Secret |
|---|---|---|
| `APP_URL` | Origin check, redirect targets, site URL | No |
| `SUPABASE_URL` | Reaching the auth service | No |
| `SUPABASE_PUBLIC_KEY` | Server-side auth client acting for the signed-in user | No |
| `SUPABASE_SECRET_KEY` | Admin tasks only. Never used to act for a user. | Yes |
| `AUTH_HOOK_SECRET` | Verifying the code delivery hook | Yes |
| `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID` | Sending the code | Yes, No |
| `MESSAGING_MODE` | `log` prints codes, `allowlist` and `live` send them | No |
| `CRON_SECRET` | Scheduler authentication | Yes |

### 12.2 Auth service configuration

Apply these in `supabase/config.toml` locally and in the dashboard for staging and production. **Confirm key names in current docs.**

| Setting | Local | Staging | Production |
|---|---|---|---|
| Phone sign-in | On | On | On |
| Email sign-in | Off | Off | Off |
| Social providers | Off | Off | Off |
| Sign-ups allowed | On | On | On |
| Site URL | `http://localhost:3000` | Staging address | `https://<your-domain>` |
| Allowed redirect URLs | Local only | Staging only | Production only |
| Code length, validity, resend wait | 6, 5 minutes, 60 seconds | Same | Same |
| Access token lifetime | 1 hour | Same | Same |
| Refresh token rotation | On | On | On |
| Send SMS hook | `http://host.docker.internal:3000/api/hooks/auth-sms` | Staging hook URL | Production hook URL |
| Hook secret | Local value | Staging value | Production value |

Every secret is different in each environment.

### 12.3 WhatsApp authentication template

One template in the "Authentication" category, in English, containing the code and a one-tap copy button. It must be approved before real sign-in works on staging or production (SETUP 11.4, PLAN O-08, T-64).

## 13. Testing checklist

### 13.1 Sign-in and registration

- [ ] A new number receives a code and lands on `/doctor/setup`
- [ ] First sign-in creates exactly one `app_users` row, one `doctors` row and seven `daily_limits` rows
- [ ] Two simultaneous first sign-ins for one number still create one set of rows
- [ ] A returning doctor lands on `/doctor/today`, an unfinished one on `/doctor/setup`, an admin on `/admin/doctors`
- [ ] Phone numbers entered with spaces, `+91`, `91` or a leading `0` all resolve to the same account
- [ ] Wrong code, expired code and too many attempts each show the right message
- [ ] Resend is blocked for 60 seconds
- [ ] The response to "Send code" is identical for known and unknown numbers
- [ ] In `log` mode the code is printed and no message is sent

### 13.2 Sessions

- [ ] Session cookies are `HttpOnly` and `SameSite=Lax`, and `Secure` outside local
- [ ] No token appears in any response body, in browser storage or in logs
- [ ] An expired access token is refreshed without the doctor noticing
- [ ] An invalid refresh token signs the doctor out cleanly
- [ ] Sign out clears cookies, and the old cookies no longer work
- [ ] "Sign out of all sessions" by the admin ends the session on the next request

### 13.3 Protection

- [ ] `/doctor/today` without a session redirects to sign-in with `next`
- [ ] Every `/api/v1/doctor/*` endpoint returns `401` without a session
- [ ] Every `/api/v1/admin/*` endpoint returns `403` for a doctor session
- [ ] `/admin/doctors` shows the not-found page to a doctor
- [ ] Doctor A cannot read, mark, undo or change anything of Doctor B, and receives `404`
- [ ] No request field can change which doctor is acted on
- [ ] A state-changing request with a foreign `Origin` is rejected
- [ ] A state-changing request with a form content type is rejected
- [ ] `next=https://example.com` and `next=//example.com` are ignored
- [ ] A role changed in the database takes effect on the next request

### 13.4 Hooks and machine access

- [ ] The code hook rejects a bad or missing signature with `401`
- [ ] The code hook writes neither the code nor the number to logs or the database
- [ ] The job endpoint rejects a wrong or missing secret
- [ ] The WhatsApp webhook rejects a bad signature before reading the body

### 13.5 Booking tokens

- [ ] A token of the wrong length or with invalid characters returns `404`
- [ ] A valid token returns only that booking, with no phone number
- [ ] Tokens do not appear in logs
- [ ] The booking page sends a strict referrer policy

### 13.6 Limits and abuse

- [ ] The sixth code request in an hour for one number is refused with a wait time
- [ ] Wrong codes beyond the limit require a new code
- [ ] Limits are counted per phone number and per network address

### 13.7 Build checks

- [ ] The build fails if browser code imports from `src/auth` or `src/lib/env.ts`
- [ ] No secret variable appears in the browser bundle

## 14. Fallback: email codes

If codes cannot be delivered over WhatsApp (ARCH V-1), doctors sign in with an **email address and a one-time code** instead. Decide before Phase 3 (PLAN Section 3.1).

| What changes | Detail |
|---|---|
| Sign-in field | Email address instead of phone |
| Delivery | The auth service's built-in email sending. The hook at `/api/hooks/auth-sms` is removed. |
| Email verification | Entering the code verifies the address. No separate verification step. |
| Configuration | Email sign-in on, phone sign-in off. A sending domain must be set up for reliable delivery. |
| Data | `app_users` gains an `email` column (one migration). `phone` stays optional. |
| Documents to update | PRD (D-3), ARCH 10.2, API.md 3.2 and 9.3, FEATURES.md F-07, SETUP.md 6.3 and 11.2, this file |

Everything else in this guide stays the same: sessions, cookies, middleware, roles and ownership checks.

## 15. Common issues and troubleshooting

| Problem | Likely cause | Fix |
|---|---|---|
| No code arrives locally | Codes are printed, not sent, in `log` mode | Read the code in the `pnpm dev` terminal |
| No code in the terminal either | The auth service inside Docker cannot reach the app | Use `host.docker.internal` in the hook address (SETUP 6.3). Make sure the app is running. Restart Supabase after changing the config. |
| Hook returns `401` | `AUTH_HOOK_SECRET` differs from the value in the auth service configuration | Make both the same, including any required prefix. Restart. |
| Signed in, then immediately signed out | Site URL mismatch, or the app was opened by network address instead of `localhost` | Use the configured address. Check the site URL setting. |
| Sign-in works locally but not on a preview site | The preview address is not in the allowed redirect URLs | Add the preview pattern in the staging auth settings |
| Redirect loop between sign-in and `/doctor/today` | Cookies are not being written in middleware, or `Secure` cookies on plain HTTP | Check the cookie helper writes to the response. `Secure` must be off locally. |
| Session lost after about an hour | The refresh step is not running | Confirm middleware covers the path and calls the auth client |
| `401` on API calls while pages work | The API path is missing from the middleware matcher, or the browser did not send cookies | Check the matcher. Check requests are same-origin. |
| `403 not_allowed` on every save | The origin check is failing | `APP_URL` must exactly match the address in the browser, including port |
| Doctor sees the not-found page on `/admin` | Working as intended | The role must be `admin` in `app_users` |
| New admin still treated as a doctor | The role was changed in the wrong environment's database | Check which database the app is connected to |
| "Too many attempts" during testing | Rate limits reached | Wait, or reset the local database with `pnpm db:reset` |
| Codes arrive late on staging | WhatsApp delivery delay | Keep code validity at 5 minutes. Check template status. |
| Code message fails with a template error | The authentication template is not approved or its name does not match | Check the provider dashboard and the templates file |
| Two accounts for one doctor | The number was entered in two formats before normalization was in place | Normalization must happen in `requestCode` before the auth service is called. Merge by hand. |
| A doctor cannot sign in after changing SIM | The sign-in number no longer receives WhatsApp | Follow Section 10.3 |

## 16. Decisions requiring approval

| ID | Decision | Recommendation |
|---|---|---|
| AU-1 | Auth SDK used on the server only, so session cookies can be `HttpOnly` | Approve, and update FEATURES.md F-07 |
| AU-2 | Open sign-up, with rate limits, relying on manual approval before a profile is public | Approve for the pilot. Move to invite-only if abused. |
| AU-3 | Session and code settings in Section 7.1 | Approve, subject to what the chosen plan supports |
| AU-4 | Extra protection for the admin account | Approve. Use a dedicated number, and multi-factor if available. |
| AU-5 | Editing the registration number after approval does not trigger re-approval | Approve for MVP |
| AU-6 | Changing the sign-in number is done by the owner, not self-service | Approve for MVP |
| AU-7 | Account deletion is manual, following the steps in Section 10.5 | Approve, subject to the legal review (PRD D-9) |
| AU-8 | Authentication rate limits in Section 11.3 | Approve as starting values |

---

*End of AUTHENTICATION.md. Any change to sign-in, sessions or access rules needs the owner's approval before work starts (AGENTS.md Section 12).*