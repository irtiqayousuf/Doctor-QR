# SETUP.md: Doctor QR

| | |
|---|---|
| Product | Doctor QR (working name) |
| Document | Step-by-step project setup, from an empty machine to a running app |
| Depends on | PRD.md, DESIGN.md, ARCHITECTURE.md, BACKEND.md, API.md, AGENTS.md, PLAN.md (all v0.1) |
| Version | 0.1 (draft) |
| Date | 2 December 2026 |

## 0. How to use this guide

| If you are... | Follow |
|---|---|
| Creating the project for the first time (PLAN task T-01) | Sections 1 to 3, then 5 to 10 |
| Joining a project that already exists | Sections 1, 2 and 4, then 5 to 10 |
| Setting up staging or production | Section 12 |
| Stuck | Section 13 |

**Notes**

- "ARCH" is ARCHITECTURE.md and "BE" is BACKEND.md.
- No version numbers are fixed in this guide. ARCH pins none: use the latest stable release of each tool at project start, and let the lockfile record it.
- Tools change their commands between releases. Where a step says **confirm in current docs**, check the tool's own documentation before running it.
- Lines starting with `#` inside command blocks are explanations, not commands.
- Local setup needs **no outside accounts**. The database, sign-in and file storage all run on your machine, and WhatsApp messages are printed to the terminal.

---

## 1. Prerequisites

### 1.1 Software

| Tool | Why it is needed | Version rule |
|---|---|---|
| Git | Version control | Any recent version |
| Node.js | Runs the app and all tooling | Current LTS |
| pnpm | Package manager | Latest stable |
| Docker Desktop (or another Docker engine) | Runs the local database, sign-in and storage | Latest stable, and it must be **running** |
| Supabase CLI | Starts and manages the local Supabase services | Latest stable |
| A code editor | VS Code is recommended (Section 2) | Latest |

### 1.2 Operating system notes

| System | Note |
|---|---|
| macOS | Works as is |
| Linux | Works as is. Make sure your user can run Docker without `sudo`. |
| Windows | Use **WSL 2** with Ubuntu, and run every command in this guide inside WSL. Keep the project folder inside the WSL file system, not under `C:\`, or file watching will be slow. Turn on WSL integration in Docker Desktop. |

### 1.3 Machine

- 8 GB of memory at least. 16 GB is comfortable, because Docker runs several services.
- About 5 GB of free disk space for Docker images.

### 1.4 Install and check

Install Git, Node.js and Docker Desktop from their official websites. Then:

```bash
# Install pnpm
npm install -g pnpm

# Install the Supabase CLI (macOS or Linux with Homebrew)
brew install supabase/tap/supabase
# Other systems: follow the install page in the Supabase CLI docs
```

Check everything is present:

```bash
git --version
node --version
pnpm --version
docker --version
docker info          # must not show an error. If it does, start Docker Desktop.
supabase --version
```

### 1.5 Accounts

| Account | Needed for local work | Needed for staging and production |
|---|---|---|
| Code hosting (GitHub) | Yes, to clone and push | Yes |
| Supabase | No | Yes |
| Vercel | No | Yes |
| Meta Business and WhatsApp | No | Yes |
| Sentry | No | Yes |
| Domain registrar | No | Yes |

## 2. Development environment

### 2.1 VS Code extensions

| Extension | ID | Purpose |
|---|---|---|
| ESLint | `dbaeumer.vscode-eslint` | Shows lint errors, including the layer rules in ARCH Section 8.1 |
| Prettier | `esbenp.prettier-vscode` | Formats on save |
| Tailwind CSS IntelliSense | `bradlc.vscode-tailwindcss` | Autocomplete for the design tokens |
| Vitest | `vitest.explorer` | Run and debug unit tests from the editor |
| Playwright Test | `ms-playwright.playwright` | Run and debug end-to-end tests |
| i18n Ally | `lokalise.i18n-ally` | See and edit English, Hindi and Urdu text side by side |
| Markdown Preview Mermaid Support | `bierner.markdown-mermaid` | Shows the diagrams in the project documents |
| EditorConfig | `editorconfig.editorconfig` | Consistent indentation and line endings |

Install them all at once:

```bash
code --install-extension dbaeumer.vscode-eslint
code --install-extension esbenp.prettier-vscode
code --install-extension bradlc.vscode-tailwindcss
code --install-extension vitest.explorer
code --install-extension ms-playwright.playwright
code --install-extension lokalise.i18n-ally
code --install-extension bierner.markdown-mermaid
code --install-extension editorconfig.editorconfig
```

### 2.2 Recommended workspace settings

Commit these in `.vscode/settings.json` so everyone gets them:

| Setting | Value | Why |
|---|---|---|
| Format on save | On | No formatting discussions |
| Default formatter | Prettier | |
| Fix lint problems on save | On | |
| Use the workspace TypeScript version | On | Same compiler as CI |
| i18n Ally locales path | `messages` | Finds the three message files |
| i18n Ally source language | `en` | English is the reference text |
| End of line | `\n` | Avoids Windows line-ending problems |

Also commit `.vscode/extensions.json` listing the IDs above, so VS Code offers to install them.

### 2.3 Other editors

Any editor works. The rules are enforced by `pnpm lint` and CI, not by the editor.

## 3. Creating the project for the first time

Do this **once**, when the repository does not exist yet (PLAN task T-01). After that, everyone uses Section 4.

### 3.1 Create the app

```bash
pnpm create next-app@latest doctor-qr \
  --typescript --tailwind --eslint --app --src-dir --use-pnpm
cd doctor-qr
```

If the installer asks further questions, accept the defaults. **Confirm the flags in current docs**, because the installer's options change.

### 3.2 Install the stack

These are the packages named in ARCH Section 2 and BE Section 2.

```bash
# Runtime packages
pnpm add drizzle-orm postgres zod next-intl \
  @supabase/supabase-js @supabase/ssr \
  @radix-ui/react-dialog lucide-react \
  qrcode sharp @sentry/nextjs

# Development packages
pnpm add -D drizzle-kit vitest tsx @playwright/test @types/qrcode

# Browsers for end-to-end tests
pnpm exec playwright install
```

| Package | Used for |
|---|---|
| `drizzle-orm`, `postgres`, `drizzle-kit` | Database queries and migrations |
| `zod` | Input validation |
| `next-intl` | Three languages and right-to-left |
| `@supabase/supabase-js`, `@supabase/ssr` | Sign-in sessions and file storage |
| `@radix-ui/react-dialog` | Accessible dialog and bottom sheet |
| `lucide-react` | Icons |
| `qrcode` | Doctor's QR code |
| `sharp` | Resizing profile photos (API.md Section 11.1) |
| `@sentry/nextjs` | Error monitoring |
| `vitest`, `@playwright/test`, `tsx` | Tests and scripts |

Adding any package beyond this list needs the owner's approval (AGENTS.md rule 9).

### 3.3 Create the folder structure

Create the folders from ARCH Section 8:

```bash
mkdir -p docs drizzle messages content scripts
mkdir -p src/{domain,services,auth,lib,i18n}
mkdir -p src/db/queries
mkdir -p src/integrations/whatsapp
mkdir -p src/components/{ui,patient,doctor}
mkdir -p src/app/api/{v1,hooks,jobs}
mkdir -p tests/{unit,integration,e2e}
```

Result:

```text
doctor-qr/
  docs/            Project documents
  drizzle/         SQL migrations
  messages/        en.json, hi.json, ur.json
  content/         Privacy and terms text
  scripts/         Seed script
  supabase/        Local Supabase configuration (created in 3.5)
  src/
    app/           Pages and API routes
    components/    UI components
    domain/        Pure business rules
    services/      Use cases
    db/            Schema, connection, queries
    integrations/  WhatsApp, storage, QR
    auth/          Sessions and roles
    lib/           Shared helpers
    i18n/          Language setup
  tests/           unit, integration, e2e
```

Copy all project documents (PRD.md, DESIGN.md, ARCHITECTURE.md, BACKEND.md, API.md, PLAN.md, this file) into `docs/`. Keep `AGENTS.md` and `README.md` in the project root.

### 3.4 Add the package scripts

Add these script names to `package.json`. The names are fixed, because every other document uses them (BE Section 2.2).

| Script | Runs |
|---|---|
| `dev` | The Next.js development server |
| `build` | The production build |
| `lint` | ESLint |
| `typecheck` | The TypeScript compiler with no output |
| `db:generate` | `drizzle-kit generate` |
| `db:migrate` | `drizzle-kit migrate` |
| `db:seed` | `tsx scripts/seed.ts` |
| `db:reset` | `supabase db reset`, then `db:migrate`, then `db:seed` |
| `test:unit` | Vitest on `tests/unit` |
| `test:integration` | Vitest on `tests/integration` |
| `test:e2e` | Playwright |

Also:

- Add `.nvmrc` containing the Node.js version in use.
- Add the `engines` and `packageManager` fields to `package.json`.
- Turn on `strict` in `tsconfig.json`.

### 3.5 Initialize local Supabase

```bash
supabase init
```

This creates `supabase/config.toml`. Commit it. Section 6.3 explains the settings to change in it.

### 3.6 Configure Drizzle

Create the Drizzle configuration file in the project root with these settings:

| Setting | Value |
|---|---|
| Schema file | `src/db/schema.ts` |
| Migrations folder | `drizzle` |
| Database type | PostgreSQL |
| Connection | The `DATABASE_URL_DIRECT` variable |

### 3.7 First commit

```bash
# Make sure secrets can never be committed
# .gitignore must contain: .env, .env.local, .env.*.local, node_modules, .next

git init
git add .
git commit -m "T-01: project foundation"
git branch -M main
git remote add origin <your-repository-url>
git push -u origin main
```

Then protect the `main` branch in your code host: require a pull request and passing checks before merging (ARCH Section 18.2).

## 4. Joining an existing project

```bash
git clone <your-repository-url>
cd doctor-qr

# Use the project's Node.js version (if you use nvm)
nvm use

pnpm install
pnpm exec playwright install
```

Then continue from Section 5.

## 5. Environment variables

### 5.1 The files

| File | Committed | Purpose |
|---|---|---|
| `.env.example` | Yes | Lists every variable with a description. No real values. |
| `.env.local` | **Never** | Your own local values |

Staging and production values are never kept in files. They are entered in the hosting dashboard (Section 12).

### 5.2 Create your local file

```bash
cp .env.example .env.local
```

### 5.3 The variables

The full list comes from BE Section 14. This is what `.env.example` contains, shown with typical **local** values:

```bash
# --- App ---
APP_ENV=local                         # local | preview | staging | production
APP_URL=http://localhost:3000         # used to build booking links and QR codes

# --- Database (from "supabase status") ---
DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:54322/postgres
DATABASE_URL_DIRECT=postgresql://postgres:postgres@127.0.0.1:54322/postgres

# --- Supabase auth and storage (from "supabase status") ---
SUPABASE_URL=http://127.0.0.1:54321
SUPABASE_PUBLIC_KEY=paste-the-public-key-here
SUPABASE_SECRET_KEY=paste-the-secret-key-here

# --- Sign-in code hook ---
AUTH_HOOK_SECRET=paste-a-generated-secret-here

# --- WhatsApp (leave empty while MESSAGING_MODE=log) ---
WHATSAPP_ACCESS_TOKEN=
WHATSAPP_PHONE_NUMBER_ID=
WHATSAPP_APP_SECRET=
WHATSAPP_WEBHOOK_VERIFY_TOKEN=

# --- Messaging ---
MESSAGING_MODE=log                    # log | allowlist | live
MESSAGING_ALLOWLIST=                  # comma-separated numbers, for "allowlist" mode

# --- Scheduled job ---
CRON_SECRET=paste-a-generated-secret-here

# --- Error monitoring (leave empty locally) ---
SENTRY_DSN=
```

### 5.4 Filling in the values

| Variable | Where the local value comes from |
|---|---|
| `DATABASE_URL`, `DATABASE_URL_DIRECT` | The database URL printed by `supabase status`. Locally, both are the same. |
| `SUPABASE_URL` | The API URL printed by `supabase status` |
| `SUPABASE_PUBLIC_KEY`, `SUPABASE_SECRET_KEY` | The two keys printed by `supabase status`. The CLI's labels for them have changed over time: the public one may be called "anon" or "publishable", and the secret one "service_role" or "secret". |
| `AUTH_HOOK_SECRET`, `CRON_SECRET` | Generate each one yourself (below) |
| WhatsApp variables | Leave empty locally |

Generate a secret:

```bash
openssl rand -base64 32
```

### 5.5 Rules

- The app checks every variable when it starts and stops with a clear message if one is missing or malformed.
- Never commit `.env.local`. Never paste a secret into a document, an issue, a chat or an agent prompt.
- Locally, `MESSAGING_MODE` is always `log`.
- When a variable is added, `.env.example`, BE Section 14 and this section are updated in the same change.

## 6. Database setup

### 6.1 Start the local services

Docker must be running.

```bash
supabase start
```

The first run downloads Docker images and can take several minutes. When it finishes it prints the local URLs and keys. To see them again at any time:

```bash
supabase status
```

Copy the values into `.env.local` as described in Section 5.4.

| Local service | Typical address |
|---|---|
| API (auth and storage) | `http://127.0.0.1:54321` |
| Database | `127.0.0.1:54322` |
| Supabase Studio (a database browser) | `http://127.0.0.1:54323` |

### 6.2 Create the tables and load sample data

```bash
pnpm db:migrate     # creates the 13 tables, constraints, indexes and Row Level Security
pnpm db:seed        # loads sample doctors and bookings
```

The seed data is described in BE Section 6. The main sample doctor has the code `demo0001`.

To start again from a clean database at any time:

```bash
pnpm db:reset
```

### 6.3 Local Supabase settings

Edit `supabase/config.toml` and commit the changes. **Confirm the exact key names in current docs.**

| Area | Setting | Why |
|---|---|---|
| Auth | Phone sign-in enabled | Doctors sign in with a phone number and a code (ARCH Section 10.2) |
| Auth | Site URL set to `http://localhost:3000` | Sessions and redirects work locally |
| Auth hook | "Send SMS" hook enabled, pointing to `http://host.docker.internal:3000/api/hooks/auth-sms`, with the secret from `AUTH_HOOK_SECRET` | Sign-in codes are handed to the app, which prints them in log mode |
| Storage | A public bucket named `doctor-photos` | Profile photos |

After changing the file:

```bash
supabase stop
supabase start
```

**Why `host.docker.internal`**: Supabase runs inside Docker, where `localhost` means the container, not your machine. This address reaches the app running on your machine. On Linux you may need to add a host mapping for it in your Docker settings.

### 6.4 Making a schema change later

Follow BE Section 5.2 exactly. In short:

```bash
# 1. Edit src/db/schema.ts
pnpm db:generate            # 2. creates a migration file
#    3. Read the new SQL file in drizzle/
pnpm db:migrate             # 4. apply it locally
pnpm test:integration       # 5. check nothing broke
#    6. Commit the schema and the migration together
```

Never edit a migration that has been merged. Never run migrations against staging or production from your machine.

## 7. API and local development configuration

There is nothing separate to install for the API. It is part of the same app and starts with it.

| Topic | Local value |
|---|---|
| App | `http://localhost:3000` |
| API base | `http://localhost:3000/api/v1` |
| Hooks | `http://localhost:3000/api/hooks/...` |
| Scheduled job | `http://localhost:3000/api/jobs/run` |

### 7.1 Things that behave differently locally

| Feature | In production | Locally |
|---|---|---|
| WhatsApp messages | Sent to the patient | Printed in the terminal running `pnpm dev` |
| Sign-in codes | Sent on WhatsApp | Printed in the terminal |
| Reminders and retries | Triggered every 5 minutes by the scheduler | You trigger the job by hand (Section 9.5) |
| Delivery results | Arrive by webhook | Do not arrive. Messages stay at "sent". |
| Error monitoring | Sent to Sentry | Shown in the terminal only |

### 7.2 Testing on a real phone

The product is used on phones, so check screens on one.

```bash
# Start the app so other devices on your network can reach it
pnpm dev --hostname 0.0.0.0
```

1. Connect the phone to the same Wi-Fi as your computer.
2. Find your computer's local network address (for example `192.168.1.20`).
3. Open `http://192.168.1.20:3000/d/demo0001` on the phone.

Booking works this way. Doctor sign-in may not, because session cookies and the configured site URL expect `localhost`. To test sign-in on a phone, use a preview site instead (Section 12).

## 8. Running the project locally

Every day:

```bash
# 1. Make sure Docker is running, then start the local services
supabase start

# 2. Get the latest code and packages
git pull
pnpm install

# 3. Apply any new migrations
pnpm db:migrate

# 4. Start the app
pnpm dev
```

Open `http://localhost:3000/d/demo0001`.

When you finish:

```bash
# Stop the app with Ctrl+C, then:
supabase stop
```

Your local data is kept between stops.

## 9. Verifying that everything works

Work through these in order. Each should take under a minute.

### 9.1 The checks pass

```bash
pnpm lint
pnpm typecheck
pnpm test:unit
pnpm test:integration
```

All four should finish without errors.

### 9.2 The API answers

```bash
curl http://localhost:3000/api/v1/doctors/demo0001
```

Expected: JSON with the sample doctor's name and clinic.

```bash
curl http://localhost:3000/api/v1/doctors/nosuchdr
```

Expected: a `404` with the code `doctor_unavailable`.

### 9.3 A patient can book

1. Open `http://localhost:3000/d/demo0001`.
2. You should see the doctor's name, the safety notice and a list of times.
3. Pick a time, enter a name and the number `9000000001`, and confirm.
4. You should land on the status page with a yellow turn ticket.
5. In the terminal running `pnpm dev`, you should see the logged confirmation message.

If today shows no open times, pick tomorrow's tab. The sample doctor is closed on some days and past times are hidden.

### 9.4 Languages work

1. On the booking page, open the language switch and choose اردو.
2. The page should flip to right-to-left, and times should still read left to right.

### 9.5 The scheduled job runs

```bash
curl -X POST http://localhost:3000/api/jobs/run \
  -H "Authorization: Bearer <your CRON_SECRET>"
```

Expected: JSON with counts such as `remindersCreated` and `messagesSent`.

### 9.6 A doctor can sign in

1. Open `http://localhost:3000/doctor/sign-in`.
2. Enter the sample doctor's phone number (printed by the seed script).
3. Read the code from the `pnpm dev` terminal and enter it.
4. You should see Today's queue with the sample bookings.

### 9.7 The database looks right

Open Supabase Studio at `http://127.0.0.1:54323`. You should see 13 tables, with rows in `doctors` and `bookings`.

### 9.8 End-to-end tests (slower)

```bash
pnpm test:e2e
```

### Quick checklist

- [ ] All four checks pass
- [ ] The doctor profile endpoint returns JSON
- [ ] A booking can be made and the ticket appears
- [ ] The confirmation message appears in the terminal
- [ ] Urdu displays right to left
- [ ] The job endpoint returns counts
- [ ] A doctor can sign in and see the queue

## 10. AI agents and MCP setup

This sets up the **development agents** defined in AGENTS.md. There are no AI agents inside the product (ARCH Section 13). Skip this section if you are not using coding agents.

### 10.1 Before connecting anything

- [ ] Read AGENTS.md Sections 1, 4 and 9
- [ ] `docs/DECISIONS.md` exists (PLAN task O-01)
- [ ] The local setup in Sections 5 to 9 works

### 10.2 Servers to connect for development

From AGENTS.md Section 4. Exact server choices and configuration belong in the MCP connection guide.

| Server type | Connect to | Access |
|---|---|---|
| Issue tracker and pull requests | The project repository | Read, comment, open pull requests. **No merge rights.** |
| Database | The **local** database only | Read, and write only for local development |
| Browser automation | `http://localhost:3000` and preview sites | Local and preview only |
| Documentation lookup | Public library documentation | Read |

Add later, when staging exists (PLAN task T-68):

| Server type | Connect to | Access |
|---|---|---|
| Error monitoring | The staging project | Read |
| Hosting logs | Preview and staging | Read |

### 10.3 Steps

1. Create the agent tool's project-level MCP configuration file in the repository (many tools use a file such as `.mcp.json`. **Confirm in your tool's docs**).
2. Add the four development servers.
3. Supply credentials through your own environment or the tool's secret store. **Do not write tokens into a committed file.**
4. Give each token the narrowest scope the server offers. Use read-only tokens wherever they exist.
5. Load AGENTS.md Section 1 plus the role prompt from Section 7 for each role.
6. Run the dry run in PLAN task A-03: take one small task through brief, build, test, fresh-session review.

### 10.4 Hard rules

- No MCP server and no agent ever receives a production database URL, a production secret, or the WhatsApp access token.
- Agents always run with `MESSAGING_MODE=log`.
- Agents work only with seed data.

## 11. External integrations

None of these are needed to run locally. Start them early anyway, because some take days or weeks (PLAN Section 1.1).

### 11.1 Domain

1. Buy the domain (PLAN task O-02).
2. Decide the final address before any QR is printed. It is inside every QR code and must never change (ARCH AA-4).

### 11.2 Supabase (database, sign-in, storage, scheduler)

Create **two** projects: staging and production. For each:

1. Choose the **Mumbai** region (ARCH AD-7).
2. Choose a plan with daily backups and no pausing when idle (ARCH V-3).
3. Note the project URL, the public key, the secret key, the pooled connection string and the direct connection string.
4. Enable phone sign-in.
5. Configure the "Send SMS" hook to call `https://<your-domain>/api/hooks/auth-sms`, and copy its secret into `AUTH_HOOK_SECRET` (ARCH V-1).
6. Create the public storage bucket `doctor-photos`.
7. Create a scheduled job that sends a `POST` to `https://<your-domain>/api/jobs/run` every 5 minutes, with the header `Authorization: Bearer <CRON_SECRET>` (ARCH V-5).
8. Confirm daily backups are on.

### 11.3 Vercel (hosting)

1. Import the repository as a new project.
2. Set the function region to **Mumbai**.
3. Choose a plan that permits commercial use (ARCH V-4).
4. Enter environment variables for each environment (Section 12.2).
5. Confirm that each pull request gets a preview site.
6. Add the domain to the production environment.

### 11.4 WhatsApp Business Platform

This has the longest waiting time. **Confirm each step in Meta's current documentation**, because the process and pricing change (ARCH V-2).

1. Create a Meta Business account and complete **business verification**. This needs business documents (ARCH AA-3).
2. Create an app with the WhatsApp product, and a WhatsApp Business account.
3. Register a phone number for sending. It cannot be a number already in use on the WhatsApp phone app.
4. Create a long-lived access token with permission to send messages. Store it as `WHATSAPP_ACCESS_TOKEN`.
5. Note the phone number ID (`WHATSAPP_PHONE_NUMBER_ID`) and the app secret (`WHATSAPP_APP_SECRET`).
6. Choose any random string as `WHATSAPP_WEBHOOK_VERIFY_TOKEN`.
7. Register the webhook URL `https://<your-domain>/api/hooks/whatsapp` with that verify token, and subscribe to message status updates.
8. Submit the message templates for approval (PLAN task O-08):

| Template | Category | Languages |
|---|---|---|
| Booking confirmation | Utility | English, Hindi, Urdu |
| Reschedule confirmation | Utility | English, Hindi, Urdu |
| Visit reminder | Utility | English, Hindi, Urdu |
| Cancelled by doctor | Utility | English, Hindi, Urdu |
| Sign-in code | Authentication | English |

9. Record the approved template names in the templates file (ARCH Section 12.1).

Use a separate test number for staging, with `MESSAGING_MODE=allowlist`.

### 11.5 Sentry (error monitoring)

1. Create one project, with separate environments for staging and production.
2. Copy the DSN into `SENTRY_DSN`.
3. Turn on data scrubbing, and confirm request bodies, cookies and headers are not captured (BE Section 11.2).
4. Set an alert for new errors, sent to the owner.

### 11.6 Code host

1. Protect `main`: pull request and passing checks required.
2. Add the CI workflow (PLAN task T-07).
3. Store the staging and production direct database URLs as CI secrets, used only by the migration step (ARCH Section 18).
4. Require manual approval on the production deployment step (ARCH AD-3).

### 11.7 Google Maps

Nothing to set up. Directions use a plain link that doctors paste in. There is no API key (ARCH Section 12).

## 12. Staging and production setup

### 12.1 Environments

| Environment | Site | Database | Messaging mode |
|---|---|---|---|
| Local | `localhost:3000` | Local Supabase | `log` |
| Preview | One per pull request | Staging database | `log` |
| Staging | Staging address | Staging database | `allowlist` |
| Production | Your domain | Production database | `live` |

### 12.2 Variables by environment

Enter these in the hosting dashboard. Mark every secret as sensitive.

| Variable | Preview | Staging | Production |
|---|---|---|---|
| `APP_ENV` | `preview` | `staging` | `production` |
| `APP_URL` | The preview address | Staging address | `https://<your-domain>` |
| `DATABASE_URL` | Staging, pooled | Staging, pooled | Production, pooled |
| `DATABASE_URL_DIRECT` | CI secret only | CI secret only | CI secret only |
| `SUPABASE_URL`, keys | Staging project | Staging project | Production project |
| `AUTH_HOOK_SECRET` | Staging value | Staging value | Production value |
| WhatsApp variables | Empty | Test number | Production number |
| `MESSAGING_MODE` | `log` | `allowlist` | `live` |
| `MESSAGING_ALLOWLIST` | Empty | Team test numbers | Empty |
| `CRON_SECRET` | Staging value | Staging value | Production value |
| `SENTRY_DSN` | Empty | Set | Set |

Rules:

- **Every secret is different in staging and production.** Generate each one fresh.
- Production data is never copied to another environment (ARCH Section 14.1).
- Preview sites share the staging database, so treat staging data as disposable.

### 12.3 How a release happens

Nobody deploys or migrates by hand. The pipeline does it (ARCH Section 18):

1. A pull request is opened. CI runs lint, type check, unit tests, integration tests and the bundle size check. A preview site is created.
2. The owner merges to `main`.
3. The pipeline applies migrations to staging, deploys staging and runs smoke tests.
4. The owner approves the production release.
5. The pipeline applies migrations to production, then deploys.

### 12.4 Production readiness checklist

- [ ] Domain connected, HTTPS working
- [ ] All variables set. The app starts without a validation error.
- [ ] `MESSAGING_MODE` is `live` in production only
- [ ] Database in Mumbai, backups on, a restore rehearsed
- [ ] Row Level Security on for every table
- [ ] Sign-in hook, scheduled job and WhatsApp webhook each point to the production domain with production secrets
- [ ] All templates approved
- [ ] A real booking on production sends a real WhatsApp message
- [ ] Error alerts and an uptime check reach the owner
- [ ] Rollback rehearsed on staging
- [ ] No seed data in production. The first admin was created as described in BE Section 6.
- [ ] No agent or MCP server holds a production credential

The full launch checklist is in PLAN Section 10.

## 13. Troubleshooting

### 13.1 Installation and start-up

| Problem | Likely cause | Fix |
|---|---|---|
| `supabase start` fails with a Docker error | Docker is not running | Start Docker Desktop, wait until it is ready, try again |
| `supabase start` reports a port already in use | Another Supabase project or database is running | `supabase stop`, or stop the other project. Check for a local PostgreSQL using the same port. |
| `supabase start` is very slow | First run is downloading images | Wait. Later starts are fast. |
| `pnpm: command not found` | pnpm is not installed, or the terminal has not reloaded | `npm install -g pnpm`, then open a new terminal |
| Wrong Node.js version warnings | Different version from `.nvmrc` | `nvm use`, or install the version in `.nvmrc` |
| The app stops at start and names a variable | A value is missing or malformed in `.env.local` | Compare with `.env.example` and Section 5.4 |
| Port 3000 is in use | Another app is running there | Stop it, or run `pnpm dev --port 3001` and set `APP_URL` to match |
| `sharp` fails to install | Missing system build tools, or a platform mismatch | Reinstall with `pnpm install --force`. On WSL, make sure you installed inside WSL, not from Windows. |
| On Windows, everything is slow | The project is under `C:\` | Move it into the WSL file system |

### 13.2 Database

| Problem | Likely cause | Fix |
|---|---|---|
| "relation does not exist" | Migrations not applied | `pnpm db:migrate` |
| Connection refused | Local services are stopped, or the URL is wrong | `supabase start`, then compare `DATABASE_URL` with `supabase status` |
| Migration fails halfway | A hand-edited migration, or a database left in a mixed state | `pnpm db:reset`. Never patch the database by hand. |
| The seed script refuses to run | `APP_ENV` is not `local` or `preview` | Set `APP_ENV=local` in `.env.local` |
| Data looks wrong after experiments | Leftover test data | `pnpm db:reset` |
| Integration tests fail only on your machine | Local services stopped, or old migrations | `supabase start`, then `pnpm db:migrate` |

### 13.3 Using the app

| Problem | Likely cause | Fix |
|---|---|---|
| The booking page shows no times today | The sample doctor is closed today, or today's times have passed | Choose tomorrow's tab |
| "This doctor is not taking online bookings" | Wrong code, or the doctor is not approved | Use `demo0001`. Check the `approval_status` column in Studio. |
| No sign-in code arrives | Locally, codes are printed, not sent | Read it in the `pnpm dev` terminal |
| No code appears in the terminal either | The sign-in hook cannot reach the app from Docker | Check the hook address uses `host.docker.internal` (Section 6.3), that the app is running, and that `AUTH_HOOK_SECRET` matches the value in `supabase/config.toml`. Restart Supabase after changes. |
| Signed in, then signed out at once | Site URL mismatch, or opened by network address instead of `localhost` | Use `http://localhost:3000`. Check the site URL in `supabase/config.toml`. |
| The job endpoint returns `401` | Wrong or missing secret | Send `Authorization: Bearer` followed by the exact `CRON_SECRET` value |
| Photo upload fails | The storage bucket is missing | Create the public bucket `doctor-photos` (Section 6.3) |
| Hindi or Urdu text shows as boxes | Fonts not loaded, or a missing message key | Check the browser's network tab for font requests, and the message file for the key |
| The phone cannot open the app | Different network, firewall, or the app bound to localhost only | Same Wi-Fi, allow the port in the firewall, start with `--hostname 0.0.0.0` |

### 13.4 Staging and production

| Problem | Likely cause | Fix |
|---|---|---|
| Deployment fails at start-up | A variable is missing in that environment | Compare the dashboard with Section 12.2 |
| "Too many connections" | The app is using the direct database URL | `DATABASE_URL` must be the **pooled** connection string |
| WhatsApp webhook cannot be verified | Verify token mismatch, or the URL is not public | Check `WHATSAPP_WEBHOOK_VERIFY_TOKEN` and that the URL opens over HTTPS |
| Messages are not sent on staging | The number is not on the allowlist, or the template is not approved | Add the number to `MESSAGING_ALLOWLIST`. Check template status in the provider's dashboard. |
| Messages fail with a template error | Template name or language does not match an approved template | Compare the templates file with the approved names |
| Reminders never arrive | The scheduled job is not running or is rejected | Check the scheduler's run history and that it sends the correct `CRON_SECRET` |
| Times are off by several hours | A time was handled without the IST helpers | Report it as a bug. All conversions must go through the clock helpers (ARCH Section 9.3). |

### 13.5 Still stuck

1. Run `supabase status` and `pnpm typecheck` and read the full output.
2. Reset: `supabase stop`, `supabase start`, `pnpm db:reset`, `pnpm dev`.
3. Search the error text in the tool's own documentation.
4. If the cause was not in this section, add it here in the same pull request as the fix.

## 14. Command reference

| Command | What it does |
|---|---|
| `supabase start` | Starts the local database, sign-in and storage |
| `supabase stop` | Stops them and keeps the data |
| `supabase status` | Shows local URLs and keys |
| `pnpm install` | Installs packages |
| `pnpm dev` | Runs the app at `localhost:3000` |
| `pnpm build` | Builds for production, to check that the build works |
| `pnpm lint` | Checks code rules |
| `pnpm typecheck` | Checks types |
| `pnpm test:unit` | Runs domain tests |
| `pnpm test:integration` | Runs service and API tests against the local database |
| `pnpm test:e2e` | Runs browser tests |
| `pnpm db:generate` | Creates a migration from schema changes |
| `pnpm db:migrate` | Applies migrations locally |
| `pnpm db:seed` | Loads sample data |
| `pnpm db:reset` | Recreates the local database with sample data |

---

*End of SETUP.md. If a setup step in this file stops working, fix the file in the same change as the fix.*