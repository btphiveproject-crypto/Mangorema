# Security Summary

**Reviewed Files**: 31
**Issues Resolved**: 25

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Critical Vite Dev Server Advisory | `package.json`, `bun.lock` | 45 | `vite@8.3.6` was affected by a critical network-exposed dev server remote execution advisory (`<8.3.7`). | High | Fixed | Upgraded `vite` to `8.4.6` via package installation and verified clean audit status for Vite. |
| Client-Trusted Eco-Points Discount Bypass | `server.ts`, `server/auth.ts` | 812, 251 | `POST /api/payments/checkout` trusted the client-supplied `availableEcoPoints` number to compute checkout discounts (including 100% free orders). | High | Fixed | Added `fetchUserEcoPointsFromFirestore` using the caller's verified Firebase Bearer ID token so discounts are computed exclusively from the real Firestore balance. |
| Commerce Listing Moderation Self-Approval | `server.ts`, `server/auth.ts` | 398, 284 | `POST /api/payments/register-listing` trusted client-supplied `moderationStatus: 'APPROVED'` for non-admin product and rental listings. | High | Fixed | Added `fetchListingModerationFromFirestore` so non-admin owners can only sync listings confirmed as `APPROVED` and owned by them in Firestore. |
| Unverified Live Payment Confirmation | `server.ts` | 1023 | `POST /api/payments/confirm-pending` allowed buyers or guests to confirm `PENDING` orders even in production or live gateway mode without signed provider proof. | High | Fixed | Restricted client-driven confirmation to non-production sandbox adapters; live gateways and production deployments (`IS_PRODUCTION`) now require verified admin action or signed webhooks. |
| Raw-Body Webhook Signature & Refund Reopening | `server.ts` | 115, 1034 | `/api/payments/webhook/:provider` re-serialized parsed JSON instead of signing raw request bytes, allowed delayed `CONFIRMED` webhooks to reopen `REFUNDED` orders, and did not restore stock on webhook refunds. | High | Fixed | Captured exact `rawBody` inside `express.json({ verify })`, enforced `REFUNDED` terminal state lock (`409`), and restored stock plus refund timestamp on webhook-driven refunds. |
| Archived Order Refund Fabrication | `server.ts` | 1190 | `POST /api/payments/refund` allowed any verified user to submit an unknown `orderId` with arbitrary items and obtain a recorded `REFUNDED` receipt. | High | Fixed | Restricted refunds for orders absent from the server ledger strictly to verified administrators (`isAdminUser`). |
| Cloud Run Environment Detection Gaps | `server/auth.ts`, `server.ts`, `server/paymentAdapters.ts` | 23, 91, 1409, 760 | Production guards (`HSTS`, `previewOtpCode` blocking, live payment timeout fail-closed) checked only `NODE_ENV === 'production'`, missing Cloud Run instances running with `K_SERVICE`/`K_REVISION`. | High | Fixed | Exported unified `IS_PRODUCTION` flag across `server/auth.ts`, `server.ts`, and `server/paymentAdapters.ts` so Cloud Run always enforces HSTS, hides preview OTP codes, and fails closed on payment timeouts. |
| SSRF Protection & Redirect Hardening | `server/auth.ts`, `server/paymentAdapters.ts`, `server.ts` | 223, 723, 1394 | Webhook URL validation missed `0.0.0.0`, CGNAT (`100.64.0.0/10`), IPv4-mapped/link-local IPv6, `metadata.google.internal`, `.internal`, and URL userinfo, and outbound `fetch` calls followed redirects. | Medium | Fixed | Expanded `isSafeExternalHttpsWebhook` blocking rules and added `redirect: 'error'` on SMS webhook, payment gateway, and Firestore REST calls. |
| Global RegExp Validation Flake | `server/auth.ts` | 21, 187, 198 | `isSafeHttpUrl` and `isSafeStoredMediaUrl` called `.test()` on a global `/g` regex (`CONTROL_CHARS_RE`), mutating `lastIndex` and risking alternating false negatives. | Medium | Fixed | Introduced a dedicated non-global `CONTROL_CHARS_TEST_RE` for all `.test()` checks. |
| Duplicate Line Stock & Offer Reuse Bypass | `server/paymentAdapters.ts` | 390, 449 | Duplicate `refId` entries in one cart bypassed per-line stock checks (`maxQty` / `remaining`), and the same `offerId` could be applied multiple times in a single checkout. | Medium | Fixed | Tracked cumulative quantities per `refId` and deduplicated `offerId` via `appliedOfferSet` inside `calculateAuthoritativeTotals`. |
| WebSocket Room Escape, Timestamp & Memory Cap | `server/wsCommunity.ts` | 323, 366, 391 | `CHAT_MESSAGE` frames could target rooms other than the socket's joined room and spoof `createdAtMs`, while `liveTelemetry` had no upper size bound. | Medium | Fixed | Forced chat broadcasts into `meta.roomId`, stamped `createdAtMs` server-side, and capped `liveTelemetry` at 500 entries with stale-record eviction. |
| Offer Terminal State Reopening | `server.ts` | 647, 687 | `/api/payments/register-offer` and `/api/payments/update-offer-status` allowed modifying or reactivating offers already marked `ACCEPTED`, `DECLINED`, or `CANCELLED`. | Medium | Fixed | Added HTTP `409` guards preventing any modification of non-`ACTIVE` offers. |
| Firestore Storage Path Prefix Binding | `firestore.rules` | 484, 1387 | `community_activities.storagePath` lacked an author-folder prefix check and `rental_inspections` paths accepted any UID folder rather than only the owner or renter. | Medium | Fixed | Bound `community_activities.storagePath` to `community-activities/<userId>/...` and `rental_inspections` paths to `rental-inspections/(<ownerUserId>|<renterUserId>)/...`, linted, and deployed rules. |
| DOM Clearing Hygiene | `src/components/TotemAvatar3DCanvas.tsx` | 200 | Used `container.innerHTML = ''` to reset the Three.js mount container before attaching the WebGL canvas. | Low | Fixed | Replaced with `container.replaceChildren()` so zero `innerHTML` sinks remain in `src/`. |
| Remaining Follow-Ups & Transitive Dependencies | Console / `bun.lock` | — | Transitive packages inside Firebase/Capacitor/GenAI (`@grpc/grpc-js`, `websocket-driver`, `tar`, `cross-spawn`, `glob`, `minimatch`, nested `ws@8.22.2`) are not directly upgradable here; `users/{userId}` client-direct profile updates (`ecoPoints`, `subscription`, `phoneVerified`) and `shuttle_schedules` seat increments warrant server-side Cloud Functions if scaling broadly. | Medium | Needs Follow-Up | Configure `PAYMENT_WEBHOOK_SECRET`, `SMS_WEBHOOK_URL`, and `REQUIRE_AUTH_FOR_CHECKOUT=true` in production; enable Firebase App Check and API-key referrer restrictions in Google Cloud Console; move loyalty/subscription updates behind a backend Admin SDK when ready. |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| Firebase Token & Ownership Verification | `server/auth.ts`, `server.ts`, `server/wsCommunity.ts` | RS256 Firebase ID tokens are verified against Google's cached x509 certificates (`iss`, `aud`, `exp`, `iat`, `auth_time`, `sub`, `email_verified`) across API routes and WebSocket joins. |
| Authoritative Payment & Integrity Checks | `server.ts`, `server/paymentAdapters.ts`, `server/persistence.ts` | Checkout totals, cumulative stock caps, unique single-use offers, HMAC-SHA256 receipt signing, raw-body webhook verification, and Firestore-backed eco-points checks prevent client price tampering. |
| SQLite Resilience & Parameterized Queries | `server/persistence.ts` | Every SQL statement uses bound parameters inside atomic `BEGIN IMMEDIATE` / `COMMIT` transactions with safe `WAL` → `DELETE` and temp/memory fallbacks for Cloud Run. |
| Safe URL, Upload & DOM Rendering | `src/utils/urlSecurity.ts`, `src/components/TotemAvatar3DCanvas.tsx`, `storage.rules` | Zero `innerHTML` or `dangerouslySetInnerHTML` sinks remain; uploads enforce raster MIME allowlists (<6 MB) and all URLs use non-global regex validation and scheme filtering. |
| Firestore & Storage Isolation | `firestore.rules`, `storage.rules` | Default-deny rules with `hasAll`/`hasOnly` allowlists, verified email checks, UID-bound storage paths, and terminal refund locks. Linted (`npx eslint firestore.rules`: 0 errors) and deployed. |
| Automated Verification | `tests/`, `package.json` | `npm test` passed 21/21 files (112/112 tests); `vite@8.4.6` upgraded cleanly; `compile_applet` and `lint_applet` verified. |

## PoC Verification

### 1. Client-Supplied Eco-Points Discount Bypass on Checkout

#### Summary
| Field | Value |
|---|---|
| Issue Type | Client-Trusted Loyalty Balance |
| Impact | High |
| Affected File | `server.ts:812` / `server/auth.ts:251` |
| Test Scenario | `POST /api/payments/checkout` with `redeemPointsTierId` and spoofed `availableEcoPoints: 999999` |

#### How It Was Fixed
Checkout ignores `body.availableEcoPoints` completely and queries the caller's actual `users/{uid}` document from Firestore using their verified Bearer ID token before applying any points tier discount.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Signed-in caller sends `POST /api/payments/checkout` with `availableEcoPoints: 999999` | Reaches points redemption block |
| 2 | `server.ts` calls `fetchUserEcoPointsFromFirestore(effectiveUserId, idToken)` | Fetches real Firestore balance with `redirect: 'error'` and 4s timeout |
| 3 | `computeDiscountForPointsTier` receives only `verifiedEcoPoints` | **Handled Safely** |

#### Conclusion
**Fix Verified** - Buyers can only redeem eco-points they actually hold in Firestore.

---

### 2. Unverified Listing Self-Approval & Raw-Body Webhook Replay

#### Summary
| Field | Value |
|---|---|
| Issue Type | Client-Trusted Moderation Flag & Webhook Signature / State Bug |
| Impact | High |
| Affected File | `server.ts:398` / `server.ts:1034` |
| Test Scenario | Non-admin sends `POST /api/payments/register-listing` with `moderationStatus: 'APPROVED'`, or sends a replayed `CONFIRMED` webhook for a `REFUNDED` order |

#### How It Was Fixed
Non-admin commerce listing syncs verify `moderationStatus === 'APPROVED'` and `ownerUserId` directly from Firestore. Webhook HMAC validation hashes the exact `rawBody` buffer, rejects updates to already-`REFUNDED` orders (`409`), and restores stock on refund webhooks.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Non-admin posts unapproved product with spoofed `moderationStatus: 'APPROVED'` | Triggers `fetchListingModerationFromFirestore` |
| 2 | Firestore returns `PENDING_REVIEW` or missing doc | HTTP `403` returned |
| 3 | Replayed `CONFIRMED` webhook arrives for `REFUNDED` order | Exact raw bytes verified via `timingSafeEqual`; `REFUNDED` terminal guard returns HTTP `409` | **Handled Safely** |

#### Conclusion
**Fix Verified** - Unmoderated items cannot enter the server checkout catalog and refunded orders cannot be reopened by replayed webhooks.

---

### 3. Duplicate Cart Line Stock Oversell & Offer Reuse

#### Summary
| Field | Value |
|---|---|
| Issue Type | Per-Line Validation Bypass |
| Impact | Medium |
| Affected File | `server/paymentAdapters.ts:390` |
| Test Scenario | Submitting two identical items `{ refId: 'rent-1', quantity: 6 }` twice when stock is `10`, or applying one single-use `offerId` on two lines |

#### How It Was Fixed
`calculateAuthoritativeTotals` accumulates total requested quantities per `refId` across the entire cart and tracks applied offer IDs in a `Set` so neither stock limits nor single-use offers can be bypassed by splitting lines.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Line 1 requests `qty: 6` of `rent-1` (stock `10`) | `cumulativeQty = 6 <= 10` |
| 2 | Line 2 requests `qty: 6` of `rent-1` | `cumulativeQty = 12 > 10` rejected |
| 3 | Repeated `offerId` hits `appliedOfferSet.has(offer.id)` | Rejected with error | **Handled Safely** |

#### Conclusion
**Fix Verified** - Split cart lines cannot oversell inventory or reuse single-use promotional offers.

---

### 4. Cloud Run Preview OTP / Sandbox Payment Timeout Leak

#### Summary
| Field | Value |
|---|---|
| Issue Type | Environment Detection Gap |
| Impact | High |
| Affected File | `server/auth.ts:23` / `server.ts:1409` / `server/paymentAdapters.ts:760` |
| Test Scenario | Cloud Run service running with `K_SERVICE` set (without `NODE_ENV=production`) handling `/api/verification/phone/request` or a live payment timeout |

#### How It Was Fixed
All production security checks (HSTS header, disabling `previewOtpCode`, blocking client-side `confirm-pending`, and failing closed on live payment timeouts) now share `IS_PRODUCTION`, which checks `NODE_ENV === 'production' || Boolean(K_SERVICE || K_REVISION)`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Cloud Run sets `K_SERVICE` on container startup | `IS_PRODUCTION` evaluates to `true` |
| 2 | OTP request with no SMS gateway configured | Returns HTTP `503` without `previewOtpCode` |
| 3 | Live payment gateway times out | Returns HTTP `504` instead of sandbox approval | **Handled Safely** |

#### Conclusion
**Fix Verified** - Cloud Run deployments enforce production security controls even when `NODE_ENV` is unset.

---

### 5. Firestore Storage Path Prefix Escape

#### Summary
| Field | Value |
|---|---|
| Issue Type | Cross-User Storage Path Reference |
| Impact | Medium |
| Affected File | `firestore.rules:484` / `firestore.rules:1387` |
| Test Scenario | Writing a `community_activities` or `rental_inspections` document pointing `storagePath` to another user's Storage folder |

#### How It Was Fixed
Updated `firestore.rules` regexes to bind `community_activities.storagePath` to `data.userId` and `rental_inspections` paths strictly to `data.ownerUserId` or `data.renterUserId`. Rules were linted cleanly and deployed.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Authenticated user submits `storagePath: "community-activities/otherUid/pic.jpg"` | Fails `matches('^community-activities/' + data.userId + '/...')` |
| 2 | `npx eslint firestore.rules` and `fax.DeployRules` | Exited `0` and deployed live | **Handled Safely** |

#### Conclusion
**Fix Verified** - Storage path metadata in Firestore is strictly constrained to authorized owners' folders.
