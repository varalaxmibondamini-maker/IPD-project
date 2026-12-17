# Security rules — manual test script

Firestore rules are the real enforcement layer. Run these checks after publishing rules
(`firebase deploy --only firestore:rules`), using the Firebase console Rules Playground or
a small script with two test accounts (a normal student and the configured admin).
(Firebase Storage is not used — proof photos go through a free serverless image function.)

## Setup
Create two Google test accounts allowed by `config.allowedEmailDomain` (or the allowlist):
- Student: `student@<your-domain>`
- Admin: `varalaxmi.lucky0912@gmail.com`

## Allowed cases (expect success)
| # | As | Operation | Why allowed |
|---|----|-----------|-------------|
| 1 | Student | Create `users/{ownUid}` with totals = 0, onboarded = false | Own profile, zeroed totals |
| 2 | Student | Update `users/{ownUid}` name / department / year / onboarded | Own editable fields |
| 3 | Student | Create `actions/{id}` with `status:'ok'`, points 0–500, CO2 0–100, `userId = auth.uid` | Verified earn path |
| 4 | Admin | Update `actions/{id}` `status:'flagged'` only | Admin spot-check |
| 5 | Student | Create `campusStats/global` with all zeros | Initial stats |
| 6 | Student | Update stats with only known numeric fields | Shared function |
| 7 | Student | Create `redemptions/{id}` in own name, cost > 0, status 'new', hidden false | Own redemption |
| 8 | Admin | Update `redemptions/{id}` `status:'used'` | Irreversible admin action |
| 9 | Student | Set `hidden:true` on own used code | Hide only |
| 10 | Student | Create `photoClaims/{hash}` once with own uid | Create-once claim |
| 11 | Signed-in | Read users, actions, stats, rides, own/admin redemptions | Read access |

## Denied cases (expect rejection)
| # | As | Operation | Why denied |
|---|----|-----------|------------|
| 1 | Unauthenticated | Read or write any collection | Must be signed in |
| 2 | Student | Create `users/{otherUid}` | Not own profile |
| 3 | Student | Update own `lifetimePoints` directly to arbitrary value | Totals via shared function only (note: see README limitation) |
| 4 | Student | Create action with `status:'flagged'` | Only admin flags |
| 5 | Student | Create action with points > 500 or CO2 > 100 | Caps |
| 6 | Student | Create action with `userId ≠ auth.uid` | Cannot earn for others |
| 7 | Anyone | Delete actions / rewards / stats | No deletes |
| 8 | Student | Update action `status` | Admin only |
| 9 | Student | Create redemption for another user | Own name only |
| 10 | Student | Create redemption with cost ≤ 0 | Positive cost |
| 11 | Student | Change redemption `status:'used'` | Admin only |
| 12 | Student | Set `hidden:true` on an unused code | Must be used |
| 13 | Student | Set `hidden:false` (un-hide) | Only true allowed |
| 14 | Student | Update or delete `photoClaims/{hash}` | Create-once, immutable |
| 15 | Student | Create a second `photoClaims/{sameHash}` | `exists()` check fails |
| 16 | Non-admin student | Read another user's redemption | Owner/admin only |
| 17 | Non-admin | Access `/app/admin` route and flag | Client guard + server rules |

Note: the rules limit *which fields* can change, but a client can still call the shared
`addAction` with arbitrary allowed values. With a pure client-side setup there is no trusted
server to recompute them; moving awards to a server function is the documented next step.
