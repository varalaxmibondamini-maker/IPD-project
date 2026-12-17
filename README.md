# Green Campus

A mobile-first web app for colleges. Students earn verified points for sustainable actions, and the campus sees a **live, honest estimate** of the CO2 it has helped avoid. Two actions are supported: waste segregation scans and carpooling. Points redeem for campus perks. Admins spot-check submissions, flag cheating and manage reward codes.

> **Every impact number is an estimate, not a measured emission.** Wet-waste figures are described as *potential methane avoided if composted* — they are only real if the waste is composted or kept out of a dumpsite.

## What's inside

- **Google sign-in** with optional allowed-domain + extra-email allowlist, and an admin list.
- **First-run onboarding** — department and year before the app opens.
- **Home** — live campus impact hero, personal card, quick actions, top-3 preview.
- **Scan wizard** — camera/upload, client-side compression, server-side AI classification with manual fallback, second timestamped proof photo, one-claim-per-photo, points only after upload succeeds.
- **Carpool** — post/find/join rides, filtered search, two-way confirmation with atomic once-only awards.
- **Rewards** — spendable balance, sample perks, random `GC-XXXX-XXXX` codes, hide used codes, "Used" badges.
- **Leaderboard** — students (lifetime points, spend never lowers rank) and departments.
- **Profile** — stats and activity history including flagged status.
- **Admin** — recent submissions with photo proof and flag-with-reversal, reward-code search and mark-used.
- Light/dark theme, responsive down to 360px, PWA manifest, toasts, confirm dialogs, skeletons, empty states, reduced-motion support.

## Tech stack & why

| Layer | Choice | Reason |
|-------|--------|--------|
| UI | Vite + React + TypeScript + Tailwind CSS v4 | Fast, clean, strongly typed |
| Routing | React Router | Real URLs, working back button |
| Auth/DB | Firebase (Spark / free, no card) | Google sign-in, Firestore atomic batches/transactions + live listeners |
| Proof photos | Netlify Function → ImgBB (optional key) with Catbox fallback | Both free, no card; key stays server-side; automatic provider fallback |
| AI | Netlify Function → Gemini API | Secret key stays server-side; free tiers; manual fallback |
| Hosting | Netlify (free) | Static site + serverless functions + auto-deploy from Git |

> **No billing is required.** Firebase Storage now mandates a Blaze (billing) account on new
> projects, so proof photos use free image hosts through a serverless function instead.
| Tests | Vitest | Pure-logic coverage |

All services used have free tiers that do not require a payment card.

## Local setup (beginner-friendly)

1. **Install Node.js 20+** and a Git client.
2. Open a terminal in this folder and run `npm install`.
3. Copy `.env.example` to `.env.local`:
   - PowerShell: `Copy-Item .env.example .env.local`
4. Fill in the `VITE_FIREBASE_*` values from your Firebase project's **web app config**
   (Firebase Console → Project settings → Your apps → Web app → SDK setup). These are public
   identifiers, not secrets. The `GEMINI_API_KEY` is **server-only** and goes in Netlify's
   environment settings (and optionally a local `.env` for function emulation) — never prefix it
   with `VITE_` and never commit it.
5. Run `npm run dev` and open the URL it prints (usually `http://localhost:5173`).
6. Run tests with `npm test`, build with `npm run build`, lint with `npm run lint`.

`.env.local`, `.env`, `service-account.json` and real credentials are git-ignored.

## Environment variables

| Name | Where | Purpose | Where to get it |
|------|-------|---------|-----------------|
| `VITE_FIREBASE_API_KEY` | `.env.local` / Netlify | Firebase web API key | Firebase web app config |
| `VITE_FIREBASE_AUTH_DOMAIN` | same | Auth domain | `<project>.firebaseapp.com` |
| `VITE_FIREBASE_PROJECT_ID` | same | Project ID | Firebase console |
| `VITE_FIREBASE_STORAGE_BUCKET` | same | Proof photo bucket | Firebase console |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | same | Sender ID | Web app config |
| `VITE_FIREBASE_APP_ID` | same | App ID | Web app config |
| `GEMINI_API_KEY` | Netlify env only (server) | Waste classification | Google AI Studio → Get API key (free) |
| `IMGBB_API_KEY` | Netlify env only (server, optional) | Proof photo hosting (primary) | https://api.imgbb.com → Get API key (free). If empty, uploads use Catbox automatically |
| `ADMIN_SERVICE_ACCOUNT_JSON` | local env only, for scripts | Seed/reset admin access | Firebase Console → Project settings → Service accounts → Generate new private key |

**Secret hygiene:** only `GEMINI_API_KEY` and the service-account JSON are secret. They are read
server-side only and are never bundled into the browser. If an external service is busy, the AI
function retries with exponential backoff then the UI shows a manual bin picker; proof upload
retries then shows a plain-language message.

## Current project (already created for you)

| Item | Value |
|------|-------|
| Firebase project ID | `green-campus-60138` |
| Display name | Green Campus |
| Region | `asia-south1` (Mumbai) |
| Web app | Green Campus Web (`1:910682629228:web:9bad2ac891607b6a67a449`) |
| Google sign-in | Enabled |
| Firestore rules | Published |

The public web config is in `.env.local` (and as a fallback in `src/lib/firebase.ts`). These are
public identifiers, not secrets. No billing/Blaze plan is used.

## Publish the security rules

1. Install Firebase CLI: `npm install -g firebase-tools`.
2. `firebase login`, then `firebase use green-campus-60138`.
3. `firebase.json` points at `firestore.rules` (Storage rules are not used).
4. Publish: `firebase deploy --only firestore:rules`.
5. In Firebase Console → Authentication → Settings → Authorized domains, add your Netlify domain.
6. Run the checks in `scripts/security-tests.md` (Rules Playground or two test accounts).

## Deploy (free, automatic from Git)

1. Push this repo to GitHub.
2. On Netlify: **Add new site → Import an existing project → GitHub**, pick the repo.
3. Build command `npm run build`, publish directory `dist`. `netlify.toml` sets these and the
   function folder automatically.
4. Site settings → Environment variables: add all `VITE_FIREBASE_*`, `GEMINI_API_KEY`, and optional `IMGBB_API_KEY`.
5. Deploy. Netlify auto-redeploys on every push to the connected branch.
6. Add the Netlify domain (`*.netlify.app`) to Firebase **Authorized domains** and to Google
   sign-in, then test sign-in on the live URL.

## Configuration (one file)

Everything editable lives in `src/config/app.ts`:
- `adminEmails` — admins (also mirrored in `firestore.rules` — update both).
- `allowedEmailDomain` / `allowedExtraEmails` — sign-in gating (empty domain = anyone allowed).
- `departments`, `years` — onboarding and rankings.
- `locality list` — carpool areas (~28 Hyderabad localities with lat/lng).
- `perks` — reward cards and costs.
- `counterEmail` — campus counter text.

No college name is hard-coded anywhere; the UI always says "Campus".

## Adding a new action type

1. Add the type to `ActionType` in `src/types/index.ts`.
2. Add its CO2 factor and wording in `src/config/constants.ts` (with sources/assumptions).
3. Extend `calcPoints()` in `src/lib/logic.ts` — this is the **only** points rule.
4. Extend the stats branch in `addAction()` in `src/lib/repository.ts` and add a field to
   `CampusStats` if it needs its own live breakdown.
5. Add UI for capturing it and tests for its points/CO2.

## How CO2 and points are calculated

See `src/config/constants.ts` and the **How we calculate this** modal on Home.
- Carpool: Haversine distance between locality centres × **0.113 kg CO2/km/rider** (BEE CAFE
  petrol-car). Each avoided trip's saving is split in half between rider and driver so the campus
  total counts each kg once.
- Wet waste: IPCC 2006 Vol.5 unmanaged food-waste methane (1.12 kg CO2e/kg) × assumed 0.1 kg/item
  ≈ **0.11 kg CO2e potential methane avoided if composted**. Only real if composted.
- Dry / recyclable / e-waste: no published figure here → 0 kg CO2, but still 5 points.
- Points: waste scan 5; carpool 10/kg rounded (min 5); caps 0–500 points and 0–100 kg CO2.

## Demo data & reset

- `npm run seed` loads demo students, scans, one carpool ride and a perk code. **Never run in a real pilot.**
- `npm run reset` clears all test collections and zeroes counters; requires `CONFIRM_RESET=RESET`.
  Both need `ADMIN_SERVICE_ACCOUNT_JSON` set locally. Demo data is never loaded automatically.

## Known limits

- With a pure client-side setup (no custom server), a technically skilled user could still call
  the shared client function with arbitrary allowed values to inflate their own totals. Firestore
  rules constrain *which fields* change and caps, but cannot recompute trust. **Next step:** move
  point awards into a trusted server function that recomputes CO2/points from verified inputs.
- Straight-line Haversine distances are estimates, not road distances.
- AI classification can be unavailable; the manual path always works.

## Setup status & remaining manual steps

### Done
- Firebase project `green-campus-60138` created on the Spark (free, no card) plan.
- Firestore database created in `asia-south1`; security rules published.
- Google sign-in enabled with support email `varalaxmi.lucky0912@gmail.com`.
- Web app registered; public config written to `.env.local`.
- Local build + 18 tests pass.

### Left for you (in order)
1. **Gemini key** — https://aistudio.google.com/apikey → **Get API key** (free). Paste it to me;
   I'll set it only in Netlify's server-side environment as `GEMINI_API_KEY`.
2. **GitHub repository URL** — create a repo and give me its URL. I will **not push** until you
   explicitly tell me to.
3. **Netlify** — I'll import the repo (or you can: **Add new site → Import an existing project →
   GitHub**), set `npm run build` / `dist`, add the env vars, and deploy. Auto-redeploy on push comes
   free with the GitHub connection.
4. **Authorized domain** — add the live `*.netlify.app` domain to Firebase Authentication →
   Settings → Authorized domains.
5. **Admin test** — sign in on the live URL with `varalaxmi.lucky0912@gmail.com`; the Admin tab appears.
6. **Before a real pilot** — run `npm run reset` (never `npm run seed`) to clear any test data.
