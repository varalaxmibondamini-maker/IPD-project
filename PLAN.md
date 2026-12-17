# Green Campus - Plan

## Stack
- Frontend: Vite + React + TypeScript + Tailwind CSS v4 + React Router
- Backend services: Firebase (Auth: Google sign-in, Firestore: data, Storage: proof photos) on Spark (free, no card)
- AI classification: Netlify Function (`netlify/functions/classify.ts`) calling Gemini API with server-side key (env var). Falls back to manual picker on failure.
- Hosting: Netlify (free tier, static + functions). PWA manifest for installability.
- Tests: Vitest + Testing Library

## Why this stack
- All free tiers, no card required.
- Firebase Auth gives one-tap Google sign-in and verifiable email for admin/rules.
- Firestore supports atomic batch writes/transactions (needed for points, claims, redemptions) and real-time listeners.
- Netlify Functions keep the Gemini key server-side.
- Vite+React is fast to build and easy to deploy.

## Folder structure
- `src/config/` - app config (admins, domain, lists, perks, localities) + constants (CO2/points formulas)
- `src/lib/` - firebase init, auth, firestore helpers, shared points/award/flag functions, hashing, image utils
- `src/components/` - shared UI (Layout, Nav, Toast, Modal, Cards, Skeletons, etc.)
- `src/pages/` - route pages (Landing, Onboarding, Home, Scan, Carpool, Rewards, Leaderboard, Profile, Admin, HowItWorks)
- `src/features/` - feature-specific logic/hooks
- `src/types/` - TS types
- `netlify/functions/` - serverless classify function
- `scripts/` - seed and reset scripts (admin SDK / client with instructions)

## Data model (Firestore)
- `users/{uid}`: name, email, department, year, lifetimePoints, lifetimeCO2, pointsSpent, createdAt, onboarded
- `actions/{id}`: userId, userName, actionType('waste_scan'|'carpool'), co2Saved, points, proofPhotoUrl, status('ok'|'flagged'), createdAt, meta
- `campusStats/global`: totalCO2, totalActions, carpoolCO2, wetWastePotentialCO2
- `rides/{id}`: driverId, driverName, fromId, toId, departAt, seatsTotal, seatsLeft, riders[{uid,name}], status('open'|'completed'), confirmations{uid:bool}, awarded{uid:bool}, distanceKm, co2PerRider, createdAt
- `redemptions/{id}`: userId, userName, perkId, perkName, pointsCost, code, status('new'|'used'), hidden, createdAt
- `photoClaims/{hash}`: userId, createdAt (doc ID = hash, create-only)

## Shared functions (single module `src/lib/points.ts` / `src/lib/actions.ts`)
- `calcPoints(actionType, co2Saved)` - only points rule
- `addAction(...)` - atomic batch: create action, update user totals, update campus stats, create photo claim (fails if exists)
- `flagAction(actionId)` - atomic: mark flagged, reverse user totals and campus stats once

## Milestones
1. Foundation + config + routing + layout + Firebase init + auth
2. Shared points/CO2 functions + tests
3. Onboarding
4. Home dashboard (live stats)
5. Leaderboard
6. Scan wizard (AI + manual fallback + proof upload + claim)
7. Carpool (post/find/join/confirm/award)
8. Rewards (redeem, codes, hide)
9. Profile + activity history
10. Admin (submissions flag, reward codes mark used) + security rules
11. PWA, polish, tests, seed/reset scripts
12. Build, deploy prep, README, checklist
