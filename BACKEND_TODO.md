# Backend TODO

A living list of changes the **backend team** needs to land for the new frontend (rebuilt in Round 1) to work end-to-end. Add a new entry whenever the frontend hits something the backend doesn't yet support, or finds a bug in existing behavior. Move items to **Done** (with date + commit if known) once verified.

Status legend: 🔴 Blocker · 🟡 Important · 🟢 Nice-to-have · ✅ Done

---

## 🟡 Delivery Deadline + Reliability (Round 8)

The frontend now models an on-time-delivery system. **The server must own this math** — the client only displays it (see `src/utils/deadline.ts` for the exact formulas the UI uses).

**Per order:**

- `promisedDate` — tailor's estimated completion (set on accept / from the accepted bid's `estimatedDays`).
- `graceDays` — auto, `min(10, max(2, ceil(promisedDurationDays * 0.25)))` where duration = promisedDate − startedAt.
- `finalDeadline = promisedDate + graceDays`.
- `deliveredDate` — when the `delivered` milestone is reached.
- `deadlineState`: `on-track | due-soon (≤2d) | overdue | met | breached`.

**Reliability (per fashioner, 0–100):** start 100, apply per completed order over a rolling window (last ~20):
| Outcome | Condition | Δ |
|---|---|---|
| Early | delivered ≤ promised − 1d | +3 |
| On time | promised − 1d < delivered ≤ promised | +2 |
| Within grace | promised < delivered ≤ finalDeadline | −1/day late (min −graceDays) |
| Breached | delivered > finalDeadline (or now > finalDeadline, undelivered) | −15 − 2/day past |

- `reliabilityScore = clamp(0,100, 100 + Σ deltas)`.
- **Effective rating** shown to Sewees = `baseRating − round((100−score)/100 × 0.6, 1)` (up to −0.6★).
- `score < 60` → "Often late" label on cards/profile.
- Server must compute these (client can't be trusted with rating math), expose `promisedDate/graceDays/finalDeadline/deliveredDate` on orders and `reliabilityScore` on fashioners, and recompute reliability when orders complete or breach (a scheduled job should flip undelivered-past-deadline orders to breached).

---

## 🟡 Tailor listings management (catalog/design detail flow)

The tailor "My listings" flow now has owner-facing detail pages plus
archive/delete actions in a ⋯ menu. Three backend gaps, currently shimmed
on the frontend:

1. **Listing engagement counts** — `Catalog` and `Design` resources need
   `viewCount` and `bookmarkCount` (bookmark = saved/wishlisted). The
   frontend types already carry them as optional fields
   (`src/types/domain.ts`) and render 0 when absent; the demo account seeds
   fixed values.
2. **Delete** — no `DELETE /catalogs/:id` or `DELETE /designs/:id`. The UI
   currently hides "deleted" listings via a persisted local set
   (`src/stores/tailor-listings-local.ts`); swap to the real endpoints when
   they exist.
3. **Archive** — no archive/unpublish state on catalogs/designs. Same local
   shim as delete. An `archived` boolean (hidden from client discovery,
   visible to the owner) would map 1:1 onto the existing UI.

## 🔴 Open — Blockers

### 1. Registration mail driver fails on staging

**Symptom:** `POST /auth/register` returns `connect ECONNREFUSED ::1:1025` after the user row is committed. End result: account _is_ created but the API responds with an error, leaving orphan accounts and a confusing UX (next attempt with the same email returns "already taken").

**Why:** Laravel is configured with `MAIL_MAILER=smtp` pointing at `127.0.0.1:1025` (MailHog default), but no mail server is listening on the staging box.

**Fix options (pick one):**

- **Quick:** set `MAIL_MAILER=log` in staging `.env` — verification emails get written to `storage/logs/laravel.log` instead of sent.
- **Proper:** configure a real SMTP provider (Mailtrap, Postmark, SES, Resend).

**Also, regardless of which you pick:** wrap the verification notification so a mail outage cannot orphan an account or surface as a registration error.

```php
// app/Http/Controllers/Auth/RegisterController.php  (or wherever register lives)
$user = User::create([...]);

rescue(
    fn () => $user->sendEmailVerificationNotification(),
    report: true, // log it, but the request still succeeds
);

return response()->json([...]);
```

Or dispatch the notification to a queue — same effect.

After the fix, restart workers: `php artisan config:clear && php artisan queue:restart`.

---

## 🟡 Open — Important

### 2. Role vocabulary: `customer`/`fashioneer` → `client`/`tailor`/`seller`

**Symptom:** Backend stores and returns `role: 'customer' | 'fashioneer'`. Frontend has since landed three first-class roles — **Client** (buyer), **Tailor** (tailor/designer) and **Seller** (storefront vendor for fabric / ready-made / accessories). Frontend currently maps at the API boundary in `src/services/api/auth.ts`, but every endpoint that mentions a role is one more place to drift.

**Suggested approach:**

- Add an enum/cast and rename DB column values (data migration:
  `UPDATE users SET role = 'client' WHERE role = 'customer';`
  `UPDATE users SET role = 'tailor' WHERE role = 'fashioneer';`).
- Add `'seller'` as a brand-new role value (not a tailor sub-type). Multi-account model: a single Person can hold one Client + one Tailor + one Seller `Account` row, sharing identity/KYC.
- Update validation rules (`Rule::in(['client', 'tailor', 'seller'])`) and any seeders/factories.
- Bump API version or coordinate a single deploy with the frontend mapping removal.

**Frontend cleanup once done:** drop `mapRole` / `reverseMapRole` in `src/services/api/auth.ts`.

---

### 3. Missing endpoints (currently mocked on frontend)

The frontend ships against in-memory mocks in `src/data/mock.ts`. These endpoints need to land for Round 2 to be real:

| Endpoint                                        | Purpose                                 | Notes                                                                                         |
| ----------------------------------------------- | --------------------------------------- | --------------------------------------------------------------------------------------------- |
| `GET /fashioners?location=&specialism=&search=` | Browse / search fashioners              | Paginated, returns the `Fashioner` shape (see `src/types/domain.ts`)                          |
| `GET /fashioners/:id`                           | Profile page                            | Include `catalogs[]`, ratings, reviewCount, completedJobs, avgTurnaroundDays, proSubscriber   |
| `GET /fashioners/:id/catalogs`                  | Catalog list (if separate from profile) | Each catalog has `visibility: 'public'\|'premium'`                                            |
| `GET /designs/:id`                              | Design detail                           | Premium designs gated server-side (Itta Plus subscription check)                              |
| `POST /sew-requests`                            | Submit a sew request                    | Carries fashionerId, designRef, measurementProfileId, fabricHandling, budget, timeline, notes |
| `GET /sew-requests` (mine)                      | Sewee's own requests                    | Filter by `status`                                                                            |
| `GET /orders` (mine)                            | Order list w/ stats                     | Sewee filter: their own                                                                       |
| `GET /orders/:id`                               | Order detail                            | Must include `milestones[]` with stage + reachedAt + note + photos                            |
| `PATCH /orders/:id/milestones/:stage`           | Fashioner updates a milestone           | Photos uploaded via multipart                                                                 |
| `GET /sew-posts`                                | Public sew post list                    | For Sewee Posts tab + home peek                                                               |
| `POST /sew-posts`                               | Sewee creates a public post             |                                                                                               |
| `POST /sew-posts/:id/bids`                      | Fashioner places a bid                  | amount + days + message                                                                       |
| `GET /fabrics`                                  | Fabric marketplace                      | Filter by category, price, location                                                           |
| `POST /fabrics/:id/orders`                      | Buy fabric (ship to fashioner option)   |                                                                                               |
| `GET /measurement-profiles` (mine)              | Sewee's saved measurement profiles      | Round 2 surface — see expanded spec below                                                     |
| `POST /measurement-profiles`                    | Create a new profile                    | `{ label, unitPreference }`                                                                   |
| `PATCH /measurement-profiles/:id`               | Update label / unit / default flag      | Multiple profiles per Sewee; one default                                                      |
| `PATCH /measurements/:id/zones`                 | Zone updates (full-object)              | ✅ Shipped — grouped `{ measurements: [{category, values}] }`, see §8.n for estimated flags   |
| `DELETE /measurement-profiles/:id`              | Remove a profile                        | If it was default, backend promotes the next one                                              |

All endpoints should follow the existing envelope: `{ data, message? }`.

---

### 4. Fashion ID resolver endpoint

**Need:** A single lookup endpoint that takes any `ITT-{TYPE}-{4 DIGITS}` ID and returns the resource (Design, Fabric, Catalog, Post, or User). This is a core viral loop mechanic per the system prompt.

```
GET /fashion-id/:id
→ 200 { type: 'D'|'F'|'C'|'P'|'U', resource: { ... } }
→ 404 { message: 'Not found' }
```

The frontend's search bar (Home page) should accept this format and route to the resolver. Reserved letters: `D`=Design, `F`=Fabric, `C`=Catalog, `P`=Post, `U`=User/profile.

---

### 5. Auth response shape: include role consistently

**Symptom:** `POST /auth/login` and `POST /auth/register` return `data.role` _sometimes_. The frontend currently falls back to whatever role the user _tried_ to sign in as.

**Suggested:** Always return:

```json
{
  "data": {
    "id": "...",
    "name": "...",
    "email": "...",
    "role": "sewee",
    "avatar": "...",
    "location": "...",
    "created_at": "..."
  },
  "token": "..."
}
```

For login, the role comes from the DB. The expected-role fallback in the frontend is a hack to be removed once the response is reliable.

---

## 🟢 Open — Nice-to-have

### 6. Premium catalog gating, server-side

Per system prompt: "Premium content gating is enforced server-side. The client never receives full premium data without verified entitlement."

**Need:** when a non-Itta-Plus Sewee fetches a premium catalog or design, return a stripped/blurred preview shape, not the real data. The frontend can render the lock UI from a single `gated: true` flag.

---

### 7. Real-time push (order timeline + notifications) — updated 2026-06-25

**Need:** a push transport (WebSocket / Server-Sent Events) so two surfaces stop relying on manual refresh:
- **Order detail** — new milestones / photos / status flips should propagate to whichever client is viewing the order without a refresh.
- **Notifications surface** — `/client/notifications` + the header bell badge should tick in as events land server-side (new bid on my post, dispute reply, payout settled, rental status change, etc.).

Laravel Echo + Pusher / Reverb is the team's stated direction. Channel layout suggestion:
- `private-order.{orderId}` — milestone + photo events, scoped to the order's participants.
- `private-user.{userId}` — notification stream for everything else (folds in marketplace, rentals, gamification claimable, dispute updates).

Frontend wiring (not yet started): an Alova-level adapter that hydrates `useRequest` caches on a matching channel event, plus a thin `useRealtime(channel, handler)` composable. Alova's `useAutoRequest` can carry the polling fallback if a push transport is unavailable on a given network. No frontend work until the channel + event-shape contract lands; flagging here so the frontend team can wire as soon as it does.

---

### 8. Measurement versioning

Per system prompt: measurements are versioned. If a Sewee edits their measurements while a job is in progress, the Fashioner should be notified and able to view the new version vs. the version attached at request time.

---

### 8.n Photo-estimate verify flags must be server-owned (new — 2026-07-09)

The scan flow pre-fills zones and badges each as "Estimated / Verify" until
the user attends to it (confirms it's accurate or updates the value). Today
those flags live in localStorage — device-local only. They are account
state: a user who scans on their phone and opens their laptop must still
see which values are unverified estimates.

**Contract:**

1. `PATCH /measurements/:id/zones` — the frontend already sends an optional
   `estimated` map alongside `measurements`:
   `{ measurements: [...], estimated: { "shoulder": "low", "sleeve": "high" } }`
   Persist these per-zone flags on the profile. Zones written WITHOUT a
   flag in the same request clear any existing flag (a manual save is a
   user confirmation).
2. `GET /measurements` / `GET /measurements/:id` — project the flags as
   `estimatedZones: { [zone]: "high" | "low" }` on the profile resource.
   The frontend type + store already read this field when present and
   fall back to the device-local copy when absent.
3. Confirm-without-edit: `POST /measurements/:id/zones/:zone/confirm`
   (no body) clears that zone's flag without rewriting the value. The FE
   currently clears locally only; it will call this when it exists.
4. Replace semantics on the zones PATCH: the grouped payload is the
   AUTHORITATIVE full set — a zone absent from the payload is deleted
   (the FE "Remove this measurement" action relies on this). If the
   controller currently merges instead of replacing, that needs to flip
   (or accept explicit `null` values as deletes — FE can adapt, say which).

### 8.o Followers list endpoint (new — 2026-07-09)

The profile's Followers/Following stats now open a follows drawer.
Following hydrates from `GET /me/following` (id lists) + the detail
endpoints. Followers has NO list endpoint — the drawer currently shows
`followerCount` with a placeholder.

**Need:** `GET /me/followers` returning pre-hydrated rows:
`{ data: [{ id, role: 'client'|'tailor', name, avatarUrl?, location? }] }`
(paginated). Bonus: pre-hydrate `/me/following` the same way so the
frontend can drop its N+1 detail fan-out.

### 8.p Payment methods / card vault (new — 2026-07-09)

The frontend has a Payment methods page (/settings/payment-methods, also
the profile "Payment" shortcut): lists saved cards, adds one via a
Paystack tokenization charge, sets default, removes. It degrades
gracefully ("almost ready" state) until these ship:

```
GET    /me/payment-methods             → PaymentMethod[]
POST   /me/payment-methods/initialize  → { accessCode, reference }   (minimal charge, void/refund after auth)
POST   /me/payment-methods/verify      → PaymentMethod               ({ reference }; persist the Paystack authorization)
DELETE /me/payment-methods/:id         → 204
PATCH  /me/payment-methods/:id/default → PaymentMethod
```

`PaymentMethod`: { id, brand, last4, expMonth, expYear, bank?, isDefault,
createdAt }. Checkouts should then prefer the default authorization
(charge_authorization) before falling back to the popup.

### 8.q Dispute lookup by dispute id (new — 2026-07-09)

Rental damage-claim disputes only expose a `disputeId` on the rental
(`POST /me/rentals/:id/dispute` returns the updated Rental) — there is no
sew order behind them, so the existing `GET /orders/:id/dispute` lookup
can't serve their thread. The frontend now has a generic `/disputes/:id`
route (rental detail links there after opening a dispute and from the
disputed-state banner) which loads via:

```
GET /disputes/:id → Dispute   (same shape as GET /orders/:id/dispute)
```

Auth: only the two parties + admins may read. Until this ships the page
degrades to a "Dispute not found" empty state with back navigation —
nothing crashes, but rental dispute threads stay unreadable, so this is
the highest-priority gap in the rental flow.

### 8.r Order timeline events — materials & dispatch (new — 2026-07-09)

The client order pages now render a hierarchical phase→step timeline
(`src/utils/order-phases.ts` + `OrderPhaseTimeline.vue`). Sew jobs show a
**Materials** phase mirroring the client's fabric-handling choice and a
**Delivery** phase with dispatch/transit steps — but today the backend
only emits the coarse `fabric-received` and `delivered` milestones, so
the intermediate steps are derived (they flip together when the next
milestone lands). To make them real:

1. **Denormalise `fabricHandling` onto `Order`** (from the SewRequest /
   sew post at acceptance). Post-born orders have NO way to know the
   fabric choice today — the frontend falls back to a generic "Fabric
   being arranged" label. Field: `fabricHandling: 'market-purchase' |
   'own-fabric' | 'tailor-sources'`.
2. **Material events** (extend `Order.milestones` or a parallel
   `materialEvents[]`, each `{ stage, at, note?, photos? }`):
   `fabric-ordered` (market purchase placed) · `fabric-shipped` (client
   dispatched own fabric) · `fabric-in-transit` · then the existing
   `fabric-received`. Tailor-sourced fabric needs only
   `fabric-sourcing-started` before `fabric-received`.
3. **Dispatch events** for the Delivery phase: `order-dispatched` and
   `order-in-transit` before the existing `delivered`.

The frontend already renders all of these steps; each event that ships
simply replaces a derived state with a real timestamp/note/photo. Nothing
breaks if they arrive incrementally.

### 8.s Client confirm-received on sew orders (new — 2026-07-09)

The Delivery phase ends with the CLIENT confirming the garment arrived
(delivered → client confirms → review), but only the tailor-side
`PATCH /orders/:id/milestones` exists — the old frontend faked the
confirmation with a local-only state flip that a reload reverted. The
frontend now calls:

```
PATCH /orders/:id/confirm-received → Order   (client-auth only;
  valid only while currentStage === 'delivered'; sets
  status = 'completed', currentStage = 'review-rating')
```

Until it ships, the page degrades: on 404/405 it routes the user to the
review form (the review POST is the real closing action today) with an
honest "Leave a review to close this order" message instead of claiming
the confirmation was recorded.

### 8.t Fashion-ID grammar + resolver coverage (new — 2026-07-10)

The frontend now treats the canonical grammar as
`ITT-{TYPE}-{SUFFIX}` with TYPE ∈ `D F C P U R A O` and SUFFIX a short
alphanumeric (2–8 chars observed). Please confirm/decide:

1. **'R' is doubly used**: ready-made products AND rental bookings both
   mint `ITT-R-…` today. Disambiguate (e.g. rentals → `B`) or confirm
   the dual use is intentional — the frontend's ID search has to know
   which resource an `ITT-R-…` code names.
2. **Resolver coverage**: `GET /fashion-id/:id` currently resolves
   design | fabric | user | catalog | ready_made | accessory. For ID
   search to be complete, orders (`ITT-O-…`), rentals, and posts
   (`ITT-P-…`) need resolution too — private kinds may resolve only
   for their owner (401/403 otherwise), which the frontend will treat
   as "no match".
3. **Suffix bounds**: confirm the minted suffix charset/length so the
   frontend pattern (`[A-Z0-9]{2,8}`, case-insensitive input) stays
   exact.

### 8.u Tailor inbox needs the design reference (new — 2026-07-10)

When a client attaches a design by Fashion ID to a direct sew request,
the tailor's inbox payload (`TailorInboxItem`) only carries a
`designSummary` string — the structured `designReference` (kind +
fashionId/designId/photos/description) never reaches the tailor UI, so
it can't render the resolved style chip the client saw when composing.
Add `designReference: DesignReference` to the inbox item (and the
request detail payload); the frontend already has the resolve+preview
machinery to render it.

### 8.v Notifications must be PROFILE-scoped (new — 2026-07-10) ⚠ PRIORITY

The notification stream is per-authenticated-USER today: `/notifications`
mixes every linked profile's notifications, `/notifications/read-all`
marks read ACROSS profiles (clearing on the Tailor side cleared the
Client's too — user-reported), and `/notifications/unread-count` counts
user-wide. Each linked profile needs its own stream view:

```
GET  /notifications?role=…          (or respect X-Itta-Profile)
POST /notifications/read-all?role=… (MUST only touch that profile's rows)
GET  /notifications/unread-count?role=…
```

Frontend mitigation shipped meanwhile (all surfaces): lists filter
client-side on `recipientRole`; "mark all read" loops the visible ids
via per-id PATCH instead of read-all; bells derive their badge from the
newest 50 filtered rows instead of the user-wide count. These get
replaced by the scoped endpoints when they ship. Related: audit EVERY
/me/* resource for user-vs-profile scoping (cart, wishlist/follows,
gamification, measurements are candidates; payment methods, addresses,
KYC identity are legitimately user-level).

### 8.w KYC + identity are PERSON-level, not profile-level (new — 2026-07-10) ⚠ PRIORITY

Scoping rule from the product owner: IDENTITY belongs to the person and
carries across linked profiles; only ACTIVITY is per-profile. Today KYC
and PersonIdentity live on the PROFILE ("the backend owns KYC on the
profile, not the auth user"), so a verified Client who links a Tailor
profile lands at tier 0 and is asked to re-verify the same NIN/selfie —
needless friction and duplicate provider spend.

Requested model:
1. `PersonIdentity` (legal name, DOB, NIN, selfie, phone) moves to the
   auth USER — one identity per human.
2. A verified tier carries over automatically when a new profile is
   linked (same person, same documents). Profile-specific extras stay
   per-profile (e.g. Tier-2 business address for Tailors) — the tier-2
   submission for a second role should only ask for the DELTA.
3. `/me/kyc` keeps returning the active profile's view, but derives
   status/tier from the person + per-profile extras.

Frontend meanwhile: KYC forms prefill from the person's merged identity
across owned profiles, and the wizard tells an already-verified person
so ("You're already verified as a Client") instead of treating them as
a stranger. Remove that mitigation copy when carry-over ships.

**PERSON-vs-PROFILE scoping map** (the frontend sends `X-Itta-Profile`
on EVERY request — Phase 15A — so each controller must consciously use
or ignore it; please confirm each row):

| Resource | Scope | Backend must… |
| --- | --- | --- |
| KYC tier + PersonIdentity | PERSON | carry over on profile link (this section) |
| Payment methods (/me/payment-methods) | PERSON | ignore the profile header — one vault per human |
| Addresses (/me/addresses) | PERSON | ignore the profile header |
| Measurements | PERSON | body data follows the human (tailors read via orders) |
| Account security (email/password/2FA/phone) | PERSON | already user-level ✓ |
| Notifications | PROFILE | scope stream + read-all + unread-count (§8.v) |
| Cart (/me/cart) | PROFILE (client activity) | confirm keying (local-only today; client-role UI) |
| Wishlist/hearts + follows | PROFILE | confirm attribution uses the header — the frontend mirror is now bucketed per profile |
| Recent-design views | PROFILE | local-only today; frontend now bucketed per profile |
| Sew orders (GET /orders) | PROFILE ⚠ HIGH RISK | ONE path serves BOTH the client's orders page and the tailor's jobs list — confirm the X-Itta-Profile header (not just the auth user) decides which side's orders return, this is the same shape that broke notifications |
| Rentals / payouts / rental-items | PROFILE | paths are role-namespaced (/me/rentals, /me/tailor/*, /me/seller/*) ✓ verified clean |
| Sew posts (mine) | PROFILE | listByClient(clientId) is explicitly id-scoped ✓ verified clean |
| Gamification (coins/streak/quests) | PROFILE by default | confirm keying — flag if product wants one shared balance |

### 8.c Marketplace cart (new — 2026-06-24)

The frontend ships a local-only cart at `src/stores/cart.ts` (localStorage-persisted) backing `/cart` (review page) and the cart icon in the marketplace header. Every line carries `{ productId, variantId?, qty, snapshot }`. Checkout reuses `POST /checkout` with the full line list — the existing endpoint already supports multi-line bodies and creates one order per seller, so no new endpoint is strictly required for the demo.

That said, a real server-backed cart is the right model long term:

| Endpoint                                | Purpose                                    | Notes                                                                                                                                                |
| --------------------------------------- | ------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /me/cart`                          | Read the user's current cart               | Returns `{ lines: [{ productId, variantId?, qty, addedAt }] }`. Server hydrates snapshots from the live product on read so the cart stays accurate. |
| `POST /me/cart/items`                   | Add (or increment) a line                  | Body: `{ productId, variantId?, qty }`. Increments if `productId+variantId` already present.                                                         |
| `PATCH /me/cart/items/:lineKey`         | Update line qty                            | Body: `{ qty }`. Qty `0` deletes.                                                                                                                    |
| `DELETE /me/cart/items/:lineKey`        | Remove a line                              |                                                                                                                                                      |
| `DELETE /me/cart`                       | Clear the cart                             | Used after successful checkout.                                                                                                                      |

**Notes:**
- Fabric lines (`kind === 'fabric'`) can stay in the cart visibly, but the existing `POST /checkout` rejects them without a `shipToTailorId`. The frontend currently bulk-checks-out only the non-fabric lines and hints the user to open the fabric product page; if the server-side cart endpoint lands, that hint can become "Set ship-to tailor" inline.
- The cart must merge across devices when both have items (server source of truth wins on conflict, oldest line wins on identical lines).
- Persist the cart for 30 days minimum; clear server-side on order placement.

---

### 8.d Bridal rentals (new — 2026-06-24)

Frontend ships a full client-side flow against a fixture in `src/data/rentals-mock.ts` + a Pinia store at `src/stores/rentals.ts`. Pages live at `/rentals`, `/rentals/:id`, `/client/rentals`, `/client/rentals/:id`. Need real endpoints before this leaves demo.

| Endpoint                                   | Purpose                                  | Notes                                                                                                                                                            |
| ------------------------------------------ | ---------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /rentals?category=&search=&page=`     | Browse catalog                           | Paginated. Returns `RentalItem[]` with `bookedWindows` so the client-side date picker can reject overlapping picks.                                              |
| `GET /rentals/:id`                         | Item detail                              | Same shape as list with full description, seller info, all current `bookedWindows`.                                                                              |
| `POST /me/rentals`                         | Book a window                            | Body: `{ itemId, startDate, endDate }`. Server validates min/max days + window overlap. Returns a `Rental` in `pending_payment` status with `total` to charge.   |
| `GET /me/rentals?status=`                  | User's bookings                          | Paginated. Filter by status (`active`/`history`).                                                                                                                |
| `GET /me/rentals/:id`                      | Booking detail                           | Includes `itemSnapshot` so the page renders even if the source item is delisted.                                                                                 |
| `POST /me/rentals/:id/pay`                 | Initialise Paystack charge for deposit + rental fee | Mirror of marketplace `pay`/`verify` flow.                                                                                                                       |
| `PATCH /me/rentals/:id/status`             | Lifecycle transition                     | Body: `{ status: 'collected' \| 'returned' \| 'cancelled' }`. Server-side validation (can only collect after `confirmed`, can only return after `collected`, etc.). |

**Notes:**
- Status transitions are linear: `pending_payment → confirmed → collected → returned`. `cancelled` is reachable only from `pending_payment` or `confirmed`. `overdue` is a server-computed projection (now > endDate AND status === 'collected'), not a state the user sets.
- On `returned`, server-side scheduled job refunds the deposit via Paystack and emits a notification.

**Seller side (new — 2026-06-25):** the seller-rentals dashboard now lives at `/seller/rentals` (list + detail + create/edit form, see `src/pages/seller/rentals/*`). Mock-backed via `useRentalsStore`'s `listForSeller` / `bookingsForSeller` / `bookingsForItem` / `setIncomingStatus` / `claimDeposit` / `createItem` / `updateItem` / `deleteItem` methods. Endpoints needed:

| Endpoint                                       | Purpose                                  | Notes                                                                                                                                                              |
| ---------------------------------------------- | ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `GET /me/rental-items`                         | Items the authenticated seller owns      | Paginated. Returns `RentalItem[]`. Frontend currently uses a demo fallback to seed-seller-id-001 when the auth user has no matches — strict filter once real.        |
| `POST /me/rental-items`                        | List a new rental item                   | Body: `CreateRentalItemPayload` (name, description, category, pricePerDay, deposit, minDays, maxDays, imageUrl?). Server stamps `sellerId` from the token.         |
| `PATCH /me/rental-items/:id`                   | Edit an existing item                    | Body: partial of the create payload. 404 if not owned by the auth seller.                                                                                          |
| `DELETE /me/rental-items/:id`                  | Delist an item                           | Reject with 409 if there's any `confirmed` / `collected` booking against it; otherwise soft-delete.                                                                |
| `GET /me/rental-bookings?status=&itemId=`      | Bookings against my items                | Paginated. Filter by status (`active`/`history`) and optionally narrow to a single item. Returns `Rental[]` with `itemSnapshot` for orphan-safe rendering.         |
| `PATCH /me/rental-bookings/:id/status`         | Seller-side lifecycle transition         | Body: `{ status: 'collected' \| 'returned' }`. Server validates transition (collect → only from confirmed, return → only from collected/overdue).                  |
| `POST /me/rental-bookings/:id/claim-deposit`   | Claim deposit on damage / no-return      | Closes the booking (`status: cancelled`), records a `depositClaim` ledger entry, refunds nothing to the client. Optional body: `{ reason?: string, photos?: [] }`. |

**Notes (seller side):**
- `POST /me/rental-bookings/:id/claim-deposit` should emit a notification to the client and surface in their /client/rentals detail so they can dispute via the existing dispute flow.
- A `GET /me/rental-revenue` aggregate (item-by-item) is nice-to-have for the dashboard's stats strip but not strictly required — the frontend can compute it from the bookings list.

---

### 8.f Coin-store catalog server-managed (new — 2026-06-25)

The reward-store catalog (`/rewards/store`) is a hard-coded frontend fixture at [src/data/store-catalog.ts](src/data/store-catalog.ts). Consumed by `RewardStorePage.vue` and `SpendModal.vue`. The shape is `StoreItem { id, category: 'boost' | 'cosmetic' | 'utility' | 'subscription', name, description, price (coins), icon: IconName, role?, available?, cosmeticSlot? }`.

Request: stand up `GET /rewards/store` returning `StoreItem[]`. Authoritative data lives server-side so the team can:
- price-tune without a frontend deploy,
- soft-launch items via `available: false` ("Coming soon" UI is already wired),
- gate items by role (`role: 'client' | 'tailor' | 'seller'`) without leaking the catalog to the wrong audience,
- track redemptions and remove items when stock runs out.

The `icon` field must remain a `IconName` enum the frontend renders via the central Icon dispatcher — server returns the name, frontend draws the SVG. No image URLs needed.

Once the endpoint lands, drop the fixture file and have `rewardsApi.storeCatalog()` hit the real route.

---

### 8.g EnKay demo tailor stub (new — 2026-06-25)

[src/data/enkay-stub.ts](src/data/enkay-stub.ts) seeds a fictional tailor "EnKay" (id `demo-enkay-1`, fashion id `ITT-U-ENKAY`) with a 10-piece catalog. The frontend interleaves these designs into the homepage Trending rail and exposes a stub tailor profile so the demo tells a complete story. Pure presentation; no real backend record.

Cleanup: create a real Tailor + Catalog + Designs record server-side (or remove the seed entirely if EnKay won't survive the demo). Once that exists, drop the import sites — search for `enkayDesigns` / `enkayTailor` / `findEnkayDesign` (currently used by `HomePage.vue` and `DesignDetailPage.vue`) and delete the stub file.

---

### 8.h Gamification system server-managed (new — 2026-06-25)

The full gamification engine (coins, tiers, quests, streaks, prompts, store) is mock-backed. Frontend reads tunable config (`TIER_DEFS`, `QUEST_DEFS`, role-scoped variants) from [src/data/gamification-mock.ts](src/data/gamification-mock.ts) and routes every event through [src/services/api/gamification.ts](src/services/api/gamification.ts). The shape, lifecycle, server vs client authority, and economy assumptions are spec'd in [GAMIFICATION_PLAN.md](GAMIFICATION_PLAN.md).

What the backend needs to own:
- `GET /me/gamification/config` returning `{ tiers, quests, economy }` keyed by `UserRole`. Today the frontend reads it from the mock fixture; the API contract is set.
- `GET /me/gamification/profile` returning the user's `{ coins, tierKey, streak, questProgress, claimable, prompts }`.
- `POST /me/gamification/events` — frontend POSTs `{ type, meta }`; server applies the deltas (coins, quest counter ticks, streak bookkeeping) and returns the updated profile.
- `POST /me/gamification/claim` — claim a quest reward (idempotent on `questId`).
- `POST /me/gamification/spend` — spend coins on a store item (`{ itemId }`); server validates affordability, decrements coins, mutates inventory if cosmetic.

Authoritative-event rule: events that confer XP/coins for irreversible actions (`order-completed`, `review-left`, `kyc-verified`) must be server-awarded — the frontend MUST NOT post these. The mock service already enforces this; carry it into the real backend.

§24 (Seller tier projection) is a sub-case of this entry — confirms the seller ladder needs the same config endpoint with the seller role.

---

### 8.n Rental terms versioning (new — 2026-06-26)

Each booking now records `termsAcceptedAt` and `termsVersion` (the version of the rental T&C the renter agreed to). The contract is auditable even after the doc is updated.

**Endpoints needed:**

- `GET /rentals/terms/current` → `RentalTerms` (`{ version, content, publishedAt, required[] }`). Frontend caches per-version; current shape in `src/types/domain.ts` + mock in `src/data/rentals-terms-mock.ts`.
- Optional admin endpoint to publish new versions.

`POST /me/rentals` should reject bookings that don't carry a `termsVersion` matching the latest published version. Frontend stamps both fields server-side at creation time as well, but the server is the source of truth.

---

### 8.m Rentals — broaden scope + damage-claim flow (new — 2026-06-26)

Frontend has broadened the rentals surface from bridal-only to any rentable fashion item — categories are now `dress | suit | traditional | jewelry | shoes | bag | accessory`. The seller editor + browse + home promo all use this set.

A real damage-claim flow now exists between seller and renter, replacing the previous binary `claimDeposit`. New states on the `Rental` resource: `inspecting`, `completed`, `damage_claimed`, `disputed`. New fields: `damageClaim: { amount, reason, photoUrls[], openedAt, sellerNotes? }`, `damageDispute: { reason, openedAt }`, `disputeId` (links to `/disputes/:id` once escalated).

**Endpoints needed (all `/me/rentals/:rental/*`):**

| Verb · path | Caller | Effect |
| --- | --- | --- |
| `POST /clean-return` | seller | Closes the booking, transitions to `completed`, triggers deposit refund. |
| `POST /damage-claim` | seller | Body `{ amount, reason, photoUrls[], sellerNotes? }`. Validates `amount ≤ rental.deposit`. Transitions to `damage_claimed`. |
| `POST /accept-damage-claim` | renter | Transitions to `completed`. Server retains the `damageClaim` record on the booking for the ledger; refunds `deposit − damageClaim.amount`. |
| `POST /dispute` | renter | Body `{ reason }`. Transitions to `disputed`. Creates a Dispute record linked to this rental; returns `disputeId`. |

Damage-claim photos use the existing `/me/uploads` axios pipeline (matches `PhotoUploader` `kind: 'dispute'` media-spec).

**Dispute system tie-in:** the existing `disputesApi` may not yet accept a rental as the underlying subject — when the renter dispute endpoint above creates a Dispute, the subject type should be `'rental'` with `rental.id` as the linked id. Add this to the Dispute schema if missing.

---

### 8.k Curated collections (spotlights, flash sales, editorial edits) (new — 2026-06-25)

**Frontend posture:** Featured surfaces on the home page (hero carousel spotlights, flash-sale banner) used to dump users on `/marketplace`, breaking the curated context. Frontend now routes those taps to `/c/:slug` — a Collection landing page that mirrors the Shopify / ASOS / Amazon "collection" idiom (hero · curated items · related collections · "more to love" tail). While the backend route is missing, the page falls back to a local fixture (`src/data/collections-mock.ts`) covering the 6 spotlight banners + 1 flash sale — same soft-landing pattern as `findEnkayDesign`.

**Endpoint needed:** `GET /collections/:slug` → `Collection` (shape in `src/types/collection.ts`).

```ts
type CollectionItemKind = 'design' | 'market' | 'fabric' | 'rental';
interface CollectionItemRef {
  kind: CollectionItemKind;
  id: string;
  // OPTIONAL inline preview — when present, the page renders without a
  // per-item detail roundtrip. Backend chooses whether to denormalise.
  preview?: { title: string; price: number; imageUrl?: string; swatch?: string; rating?: number };
}
interface Collection {
  slug: string;
  title: string;
  subtitle?: string;
  heroImageUrl?: string;
  heroBg?: string;            // CSS gradient fallback
  tagLabel?: string;          // "Spotlight" / "Flash Sale" / "Editor's Pick"
  tagTone?: 'gold' | 'coral' | 'teal';
  items: CollectionItemRef[];
  relatedSlugs?: string[];    // sister collections
  expiresAt?: string;         // ISO; when set the page renders a countdown
}
```

**Admin surface:** `POST /admin/collections` / `PATCH /admin/collections/:slug` so an editor can curate slugs without a code release. Seed the 6 banner slugs (`spotlight-1` … `spotlight-6`) + `flash-sale-weekend` on deploy so the live URLs match the homepage banner ordering today.

**Hero images.** Today the 6 spotlight banner PNGs live in `public/banners/spotlight (N).png` (frontend asset). When `heroImageUrl` is server-curated these can move to S3 / CDN and the public/ copies can be deleted.

**Optional later:**
- `GET /collections` — admin index of all collections.
- `expiresAt` enforcement (return 404 once expired, or expose an `endedAt` and let the page show "Ended").
- Inline `preview` denormalisation on the items so the page doesn't need per-kind detail calls; or skip and let the page hydrate on demand.

---

### 8.b "Picked for you" personalised rail (new — 2026-06-23)

Homepage Explore tab carries a `Picked for you` rail (between the Flash sale banner cluster and the "See what people are asking for" section). It's currently stubbed on the frontend — it just reuses the trending designs list reversed + sliced. Need a proper endpoint.

| Endpoint              | Purpose                          | Notes                                                                                                                                          |
| --------------------- | -------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /me/picks`       | Personalised marketplace rail    | Returns up to ~12 items mixing `Design[]` and/or `MarketProduct[]`. Same envelope `{ data: T[] }`. Server picks the mix per signals below.    |

**Signals the server should weight (rough priority order):**

1. Items in the same category as recent wishlist adds.
2. Items from tailors the user follows or has hearted previously.
3. Items matching the user's `contentGender` preference.
4. Items recently viewed (so the rail surfaces "almost bought" items).
5. Cold-start fallback: top-rated unseen items in the user's region.

**Notes:**

- Cache key includes the viewer's userId; don't share responses across users.
- If signals are sparse (new user), fall back to trending + content-gender filter; the rail must always return at least 6 items so the home doesn't render an empty section.
- Items here should NOT overlap with the items the page also shows in the Trending rail above — the server should dedupe against a small list passed in `?exclude=id1,id2,...` (the frontend will pass the trending ids).

---

## 🟡 Round 2 additions (measurement profile system)

### 9. Measurement profile data model

Frontend Round 2 ships the Sewee measurement system. The on-the-wire shape it expects matches `MeasurementProfile` in `src/types/domain.ts`:

```ts
{
  id: string;
  seweeId: string;
  label: string;             // user-given, e.g. "Current", "Formal wear"
  isDefault: boolean;        // exactly one default per sewee
  values: {                  // partial — sewee fills these in over time
    shoulder?: number;       // ALL VALUES IN CENTIMETRES, regardless of unitPreference
    bust?: number;
    waist?: number;
    hip?: number;
    sleeve?: number;
    inseam?: number;
  };
  unitPreference: 'cm' | 'in'; // UI display preference only; storage is always cm
  updatedAt: string;         // ISO timestamp
}
```

**Constraints the backend should enforce:**

- A Sewee has **at most one default profile** at a time. Setting a profile as default must atomically unset the previous default.
- Deleting the default must promote another profile to default (the next-most-recently-updated is fine).
- `values.*` validated against a sane range (see `src/data/measurement-zones.ts` for cm ranges).
- `seweeId` derived from the auth token — never trusted from the request body.

### 10. Auto-attach measurement profile to `POST /sew-requests`

**Need:** the sew request payload carries `measurementProfileId`. Backend should:

1. Reject the request if the profile doesn't belong to the authenticated Sewee.
2. **Snapshot** the profile's `values` into the sew request at creation time (per item #8 above — versioning). Subsequent edits to the profile do NOT mutate the snapshot on existing requests/orders.

### 11. Measurement completion isn't blocking

The frontend allows sending a sew request with a partial profile (currently shows "X% complete" warning). The backend should accept partial profiles but include the completion% in the request payload visible to the Fashioner so they can ask for missing measurements before accepting.

---

## 🟢 Round 3–5 frontend stance (no backend dependency)

**Update — auth is now mocked too.** Per user direction the frontend ships entirely self-contained — `src/services/api/auth.ts` no longer hits the Laravel backend. Two demo presets (`sewee@itta.demo.ng` / `fashioner@itta.demo.ng`, password `demo`) are surfaced as one-tap buttons on the login page. Any other email/password also works; role is inferred from the email (contains "fashion"/"tailor"/"designer" → Fashioner, otherwise Sewee).

To re-enable real backend auth:

1. Restore the alova-based implementation in `src/services/api/auth.ts` (kept in git history; the contract — `login`, `register`, `me`, `logout` returning `AuthResponse`-shaped data — is preserved).
2. Re-add the `setUnauthorizedHandler` call in `src/main.ts` so 401s bounce to login.
3. The mock can stay as the offline-dev fallback.

Other (non-auth) frontend stance:

What this means for the backend team:

- The **shape** of every mocked endpoint matches the type definitions in `src/types/domain.ts`. When you implement the real endpoints, return the same shapes and the swap-in is a one-file change per resource (each `src/services/api/*.ts` currently calls `mock.ts` — swap that to `alova.Get/Post/Patch(...)`).
- All API endpoint asks (items 3–11 above) are still the canonical list.
- The Round 3/4/5 surfaces (Sewee posts/marketplace/notifications/search, Fashioner dashboard/inbox/jobs/listings/bids/profile, settings, subscription page) all exist and are functional with mocks — including state transitions like accept/decline, place bid, milestone advance, set-default-profile, mark-notification-read. When endpoints land, those state changes need to persist server-side.

### 12. New domain shapes introduced in Round 3/4

Frontend now models these resources (see `src/types/domain.ts`):

- **Bid** — Fashioner's offer on a Sew Post. Status: `'pending' | 'shortlisted' | 'accepted' | 'declined'`. Accepting a bid must atomically decline siblings on the same post and auto-create a Sew Request → Order.
- **Review** — Sewee→Fashioner after completed order. Fashioner can reply once.
- **PortfolioItem** — image card on Fashioner profile (separate from catalog/design records).
- **Notification** — recipient-role-scoped, has `read: boolean`, kind, optional `href` for deep-link.

Endpoints needed:

- `GET /sew-posts/:id/bids`, `POST /sew-posts/:id/bids`, `PATCH /bids/:id` (shortlist/accept/decline)
- `GET /fashioners/:id/reviews`, `POST /orders/:id/review` (Sewee writes), `POST /reviews/:id/reply` (Fashioner replies)
- `GET /fashioners/:id/portfolio`, `POST /fashioners/me/portfolio` (multipart upload)
- `GET /notifications`, `PATCH /notifications/:id/read`, `POST /notifications/read-all`

### 13. Fashioner inbox endpoint

The Fashioner Requests Inbox shows direct sew requests from Sewees (separate from public Sew Posts). Endpoint shape — see `FashionerInboxItem` in `src/data/mock.ts`:

```
GET /fashioner/inbox             → list, filterable by status
GET /fashioner/inbox/:id         → detail
POST /fashioner/inbox/:id/accept → status='accepted', auto-creates Order
POST /fashioner/inbox/:id/decline
POST /fashioner/inbox/:id/reply  → status='replied', opens message thread
```

### 14. Subscription / payments (Itta Plus + Pro)

`/settings/subscription` shows plan + feature list + monthly price. The CTA is a no-op today. Needed:

- `GET /subscription` — current plan, status, next billing date, trial end
- `POST /subscription` — start subscription (returns Stripe/Paystack checkout session URL)
- `DELETE /subscription` — cancel (stays active until next billing date)
- Webhooks → flip `proSubscriber` / `plusSubscriber` flags on the user record
- Tax / VAT handling for Nigeria

### 15. Search

`/sewee/search` runs client-side filtering across the mock lists. Backend needs a single `GET /search?q=&type=` endpoint (or one per type) that searches fashioners + designs + fabrics + posts in one shot. Also wire the Fashion ID lookup (item #4) so pasting `ITT-D-XXXX` routes directly to the resource detail.

### 16. Multi-account (Person → Account[*])

Frontend now models a `Person` that holds 1-2 `Account`s, one per role (Client / Tailor). The Pinia auth store persists `{ token, person, activeAccountId }`. Backend needs:

- `Person` entity: `id`, `email`, `passwordHash`, `identity` (legal name, DOB, NIN, selfie, phone, address) shared across the Person's accounts.
- `Account` entity belongs-to Person: `id`, `role` (client | tailor), `userProfileId` (FK to the role-specific profile record), `kycTier`, `kycStatus`, `bvn?`, `businessAddress?`, `createdAt`. Unique constraint: one account per (person, role).
- `POST /auth/login` returns `{ token, person: { id, email, identity, accounts[], primaryAccountId }, activeAccountId }`. `activeAccountId` should default to the role-matching account for the email used, then primary.
- `POST /auth/accounts` to link a second account for the same Person, accepts the new role's draft profile, returns the appended `Account`.
- `POST /auth/switch-account` (or stash `activeAccountId` in the JWT claim and rotate the token) so subsequent API calls scope to the right role-data partition. Most existing endpoints (orders, jobs, listings, follows, measurements) should accept the token and resolve "me" from the active account.
- Account-scoped data: orders/bids/jobs/reviews/measurements live on the role-specific profile, not the Person. Wishlist and follow lists are account-scoped today; confirm if they should stay that way or roll up to the Person.

### 17. KYC (Tier 0 → 1 → 2)

Mock implementation: `src/services/api/kyc.ts` auto-flips submissions to "verified" after 3s; demo NINs starting with `0000` and BVNs starting with `20000` simulate rejections. Real backend needs:

- Provider integrations (Smile ID, VerifyMe, or Dojah are common in NG):
  - **NIN lookup**, validates 11-digit NIN against NIMC, returns identity record for biometric match.
  - **Selfie liveness**, Smile ID Smart Selfie or equivalent, anti-spoofing.
  - **BVN lookup**, validates 11-digit BVN against NIBSS, returns the bank-of-record details. Required for Tailor payouts.
- `POST /kyc/tier1` body: `{ legalName, dateOfBirth, nin, phone, selfiePhotoId }`. Returns `{ status: 'pending' | 'rejected', rejectionReason? }`. Async webhook flips to `verified` when provider confirms.
- `POST /kyc/tier2` body: `{ bvn, businessAddress | addressLine1+city+state }`. Same flow.
- `GET /kyc/status` returns `{ tier, status, submittedAt, verifiedAt, rejectionReason }` for the active account.
- File storage for the selfie (S3 + signed URLs, with TTL).
- Encryption-at-rest for NIN/BVN. Never log them, never echo them back to client beyond the last 3 digits.
- Audit log on every read/write (KYC data is regulated PII).
- Webhook signature verification when the provider posts back.

### 18. KYC gates (server-side enforcement)

Frontend gates these client-side; server must enforce too:

- `POST /bids` should reject if the active Tailor account `kycTier < 1`.
- `POST /orders` should reject if the active Client account `kycTier < 1` AND `price > ₦50,000`.
- `POST /payouts` (item #19) should reject if active Tailor account `kycTier < 2`.

Surface the failing gate in the error response so the client can open the KYC gate modal with the right tier requirement.

### 19. Payouts

`/tailor/payouts` shows available balance + a withdraw form gated by Tier 2 KYC. Backend needs:

- `GET /tailor/balance` returns `{ available, pendingHold, lifetimeEarnings, currency }`. "Available" = net of platform fee, refunds, and pending escrow holds.
- `GET /tailor/payouts?limit=&cursor=` paginated payout history.
- `POST /tailor/payouts` body: `{ amount }`. Bank account is read from the BVN linkage, not user-supplied. Returns `{ id, status: 'queued' }`; webhook updates to `paid` / `failed`.
- Disbursement integration with Paystack Transfers, Flutterwave Transfers, or NIBSS NIP.
- Fee model: 1.5% above ₦50,000 (matches the inline copy in the withdraw sheet) is a placeholder; backend owns the canonical fee schedule.
- Daily / monthly payout caps tied to KYC tier.

### 20. Verified badge projection

The public Tailor profile (`/tailors/:id`) shows a "Verified" / "Pro Verified" badge from `Tailor.verifiedTier`. Backend should project the account-level KYC tier onto the public Tailor resource (don't leak the full AccountKyc shape). Recompute when KYC status changes.

---

## 🟡 Seller role (new — Round 10)

### 21. Seller storefront endpoints

Seller is a **third first-class role** (not a Tailor sub-type). A single Person can hold any combination of Client / Tailor / Seller `Account` rows. Frontend is wired against alova Methods at the URLs below — `src/services/api/sellers.ts` is the canonical shape. Server should publish a public `Seller` resource (the storefront identity) without leaking the underlying account / KYC structure.

| Endpoint                                                | Purpose                           | Notes                                                                                                  |
| ------------------------------------------------------- | --------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `GET /sellers?category=&location=&search=&sort=`        | Browse / search sellers           | Paginated. Returns the `Seller` shape (see `src/types/domain.ts`)                                      |
| `GET /sellers/:id`                                      | Public storefront                 | Include rating, reviewCount, fulfilledCount, avgFulfilmentDays, online, reliabilityScore, verifiedTier |
| `GET /sellers/by-handle/:handle`                        | Storefront by handle              | Same shape as `:id`; supports vanity URLs (e.g. `/sellers/by-handle/aisha-fabrics`)                    |
| `GET /sellers/:id/reviews`                              | Reviews + histogram               | Returns `{ items: Review[], summary: { avg, count, histogram: { 1..5 → n } } }`                        |
| `GET /me/seller/products?kind=&status=`                 | Own product list                  | `kind: 'ready-made' \| 'fabric' \| 'accessory'`; status: `'live' \| 'draft' \| 'delisted'`             |
| `GET /me/seller/products/:id`                           | Own product detail                | Returns `MarketProduct` w/ `imageIds[]`, `targetGender`, audience tags                                 |
| `POST /me/seller/products`                              | Create product (KYC Tier 1 gated) | Body: `{ kind, title, price, imageIds[], targetGender, sizes?, description, showSocialProof? }`        |
| `PATCH /me/seller/products/:id`                         | Update product                    | Same body fields, all optional. `showSocialProof` is a togglable boolean.                              |
| `DELETE /me/seller/products/:id` _or_ `POST .../delist` | Take product off-store            | Soft delete preferred — orders may still reference it                                                  |

**Server-side gates:**

- `POST /me/seller/products` must reject if the seller's KYC tier < T1 (`tier 0` accounts cannot list).
- Storefront listing requires `verifiedTier >= 1` to appear in public browse.

**`showSocialProof` field (new — 2026-06-23):**

- Boolean column on the product table, defaults to `true` server-side when omitted on create.
- When `false`, the public product listing endpoints (`GET /products`, `GET /sellers/:id` storefront, `GET /products/:id`, search results) should **still** return `soldCount` and `rating` (the seller may flip it back on), but the frontend hides the row. The frontend treats `undefined` as visible — return the explicit boolean so the toggle round-trips on edit.
- The toggle is one switch tied to **both** soldCount + rating display. There is no separate sold-only or rating-only flag — keep it as a single column.
- **Display rule (frontend):** rating is the anchor — a product with `soldCount > 0` but no `rating` does **not** show the row. The row only renders when `rating` is present AND `showSocialProof !== false`. Sold count inside the row is still optional (hidden when zero/null).

---

### 22. Seller order fulfilment

Reuses the existing `MarketplaceOrder` + `MarketplaceOrderLine` shape (no separate "SellerOrder" entity) — fulfilment is the seller-side view of the same orders the Client placed.

| Endpoint                             | Purpose                        | Notes                                                                                                                                |
| ------------------------------------ | ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------ |
| `GET /me/seller/orders?status=`      | Seller's order queue           | Filter by `'open' \| 'shipped' \| 'delivered' \| 'cancelled'`. Returns `MarketplaceOrder[]` scoped to lines fulfilled by this seller |
| `GET /me/seller/orders/:id`          | Order detail (fulfilment view) | Includes `lines[]`, shipping address, paid amount, current stage                                                                     |
| `PATCH /me/seller/orders/:id/status` | Advance stage                  | Body: `{ status: 'shipped' \| 'delivered', trackingNumber?: string }`. `shipped` requires `trackingNumber`                           |

**Notes:**

- Status transitions: `open → shipped → delivered`. Reverse not allowed; cancellation goes through dispute (see existing dispute flow, item #x in the disputes plan).
- When status transitions to `delivered`, queue a payable-balance entry for the seller (see #23).
- A single `MarketplaceOrder` may span multiple sellers (cart with mixed-store lines). `/me/seller/orders` returns only orders containing at least one line owned by this seller; the seller advances **their** lines independently.

---

### 23. Seller payouts (separate from tailor payouts)

Mirrors the tailor payout mechanic but earnings come from completed marketplace orders, not job milestones.

| Endpoint                  | Purpose             | Notes                                                                                                                     |
| ------------------------- | ------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `GET /me/seller/balance`  | Available + pending | Returns `{ available: number, pending: number, currency: 'NGN', lastPayoutAt?: string }`                                  |
| `GET /me/seller/payouts`  | Withdrawal history  | Paginated `SellerWithdrawal[]`: `{ id, amount, fee, status, requestedAt, settledAt?, reference? }`                        |
| `POST /me/seller/payouts` | Request withdrawal  | Body: `{ amount: number }`. Reject if `amount > available`, if KYC tier < T2, or if amount below floor (currently ₦5,000) |

**KYC gate:** Tier 2 required to request a payout (matches existing tailor payout gate — see item #18).

**Disbursement:** Same provider story as tailor payouts (item #19) — Paystack Transfers / NIBSS NIP / Flutterwave Transfers.

**Fees:** Backend owns canonical fee schedule. Frontend currently shows the same 1.5% > ₦50,000 placeholder as tailor payouts.

---

### 24. Seller tier projection

Seller has its own gem ladder (stall / vendor / merchant / premier — see `SellerTierKey` in `src/types/domain.ts` and `TIER_DEFS` in `src/data/gamification-mock.ts`). Server should compute tier from the same gamification config endpoint (`/me/gamification/config` + role) — no new endpoint needed, but ensure the seller ladder entries are seeded server-side once gamification leaves mock.

---

### 25. Tailor payout endpoints (parity with seller)

Mirrors the seller payout shape (see #23) so the `/tailor/payouts` page, the Tailor home "PAYABLE" tile and the profile earnings strip read the same numbers. Frontend is wired against alova Methods in `src/services/api/tailor-payouts.ts`.

| Endpoint                   | Purpose              | Notes                                                                                                                                                                                                |
| -------------------------- | -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /me/tailor/balance`  | Available + clearing | Returns `{ available: number, pendingClearance: number, lifetime: number, currency: 'NGN' }`. `available` = lifetime − paid withdrawals; `pendingClearance` = total of active orders still in flight |
| `GET /me/tailor/payouts`  | Withdrawal history   | Paginated `TailorWithdrawal[]`: `{ id, amount, bankSummary, status: 'pending'\|'paid'\|'failed', requestedAt, paidAt?, failureReason? }`                                                            |
| `POST /me/tailor/payouts` | Request withdrawal   | Body: `{ amount: number }`. Reject if `amount > available`, KYC tier < T2, or below floor (₦5,000)                                                                                                   |

**KYC gate:** Tier 2 required to request a payout (same as seller — item #18).

**Earnings derivation (server-side):**

- `lifetime` = `SUM(order.price)` for orders where `tailorId = me AND status = 'completed'`.
- `pendingClearance` = `SUM(order.price)` for orders where `tailorId = me AND status = 'active'` (clear on delivery).
- `available` = `lifetime - SUM(tailor_withdrawals.amount WHERE status = 'paid')`.

**Disbursement:** Same provider story as item #19 — Paystack Transfers / NIBSS NIP / Flutterwave Transfers. Until landed, the page shows zeros and the withdraw button is disabled (`:disabled="available <= 0"`), which is the expected empty state.

---

## 🟡 Curator role (new — internal team)

### 26. Curator as fourth first-class role + admin-only provisioning

Curators ingest designs into the public discovery library — they don't transact. The role is **admin-provisioned only**: it is NOT in the public sign-up flow (`/auth/register`) and NOT in the self-link UI (`linkableRoles` excludes it in `src/stores/auth.ts`).

- Extend role vocabulary (see #2): `Rule::in(['client', 'tailor', 'seller', 'curator'])`.
- Reject `role = 'curator'` on `POST /auth/register`.
- New endpoint `POST /admin/users` provisions any role from the admin dashboard — see #29 below.

The `Curator` shape (see `src/types/domain.ts`) is intentionally tiny: `submissionsCount` + `approvedCount`. Identity / KYC reuses the multi-account model — a single Person may hold a curator account alongside client/tailor/seller.

---

### 27. Curator submission endpoints

The submit form, library page, and submission detail bind against alova Methods in `src/services/api/curator.ts`.

| Endpoint                              | Purpose                                   | Notes                                                                                                                     |
| ------------------------------------- | ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `GET /me/curator/stats`               | Dashboard counters                        | Returns `{ pending, approved, rejected, totalSubmissions }`                                                               |
| `GET /me/curator/submissions?status=` | Curator's own submission queue, paginated | Filter: `pending` / `approved` / `rejected` / omitted                                                                     |
| `GET /me/curator/submissions/:id`     | Single submission detail                  | Returns full `CuratorSubmission` shape incl. `rejectionReason` when applicable                                            |
| `POST /me/curator/submissions`        | Queue a new submission for moderation     | Body: `{ title, images[], category, subCategory?, designerId?, designerName, notes? }`. Images are already-uploaded URLs. |
| `PATCH /me/curator/submissions/:id`   | Edit a pending submission                 | Reject if status ≠ `pending`                                                                                              |
| `DELETE /me/curator/submissions/:id`  | Curator withdraws a pending submission    | Reject if status ≠ `pending`                                                                                              |

**Moderation flow:** Submissions enter as `pending`. Admin reviews on `/admin/listings` (or a dedicated `/admin/curator-queue`). Approval projects the submission into the public `Design` library; rejection stamps `rejectionReason` so the curator sees moderator feedback.

**Image upload:** Curators upload through the existing `POST /me/uploads` endpoint (axios FormData), then send URL strings here — same pattern as every other image flow.

---

### 28. Fashion designer registry

Designers are attribution metadata for curator submissions — they are NOT Itta platform users. Distinct from `Tailor` (tailors) and `Seller` (vendors).

| Endpoint                         | Purpose                               | Notes                                                                         |
| -------------------------------- | ------------------------------------- | ----------------------------------------------------------------------------- |
| `GET /curator/designers?search=` | Autocomplete the submit form dropdown | Paginated. Returns `FashionDesigner[]`: `{ id, name, origin?, bio? }`         |
| `GET /curator/designers/:id`     | Designer profile                      | Public — design detail pages link here for attribution                        |
| `POST /curator/designers`        | Curator adds a new designer           | Body: `{ name, origin?, bio? }`. Backend dedupes case-insensitively on `name` |

On a submission with `designerId = null` and a free-text `designerName`, the backend should also create-or-find the designer entry so future submissions can pick it from the dropdown.

---

### 29.y MarketplaceOrderLine should carry an image URL

`MarketplaceOrderLine` (returned on `GET /marketplace-orders/:id`) has `name`, `variant`, `unitPrice` etc. but no `imageUrl` field. The purchase detail page now renders a 56×56 thumbnail per line so buyers can visually confirm what they ordered — without a real URL, the frontend falls back to a deterministic placeholder image keyed on the listing id (see `lineImage()` in `src/pages/shared/PurchaseDetailPage.vue`).

**Action:** Denormalise an `imageUrl` (or `images[]`) onto each line at the time the order is created — the source-of-truth listing image at purchase time, not the live one. Storing it on the line avoids N+1 lookups on order detail and survives if the listing is later delisted or has its image replaced.

---

### 29. Admin-side user provisioning

| Endpoint            | Purpose                             | Notes                                                                                                                                              |
| ------------------- | ----------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `POST /admin/users` | Provision a new account of any role | Body: `{ name, email, role: 'client'\|'tailor'\|'seller'\|'curator', location?, notes? }`. Returns `AdminUser`. Sends a temporary-password email. |

This is the only way a `curator` row gets created. The admin UI is at `/admin/users/new`; the role picker exposes all four roles. Backend should:

- Validate role against the same enum used everywhere (`'client' | 'tailor' | 'seller' | 'curator'`).
- Generate a strong temporary password, store hashed, email the cleartext to the user with a "must change on first login" flag.
- Require `users.manage` permission (already gated in the admin store).
- Audit-log the creation with the admin actor + role.

---

## ✅ Done

_Note: this list was written FE-side and long predates the backend build. Most
items below the blockers were already shipped before anyone updated this file —
the entries here are the ones reconciled + verified against the live API on
2026-07-09. Treat unchecked older items as "verify before building"; the API
already covers collections, cart, curator+designers, rentals (incl. damage-claim
+ terms), seller/tailor payouts, KYC + gates, gamification, fashion-id resolver._

- **§8.b + §8.m — Measurement zones (grouped batch + 26-zone set)** — 2026-07-09,
  itta-api `6ef894a`. `PATCH /measurements/:id/zones` accepts
  `{ measurements: [{ category, values }] }` (legacy `{ zone,value }` / `{ values }`
  still work); backend zone catalogue expanded 6→26 with groups + cm ranges.
- **§8.i + §29.zzz — Sew-post lifecycle** — 2026-07-09, itta-api `28a67d6`.
  `DELETE /sew-posts/:id` (403 stranger / 409 awarded, withdraws live bids +
  notifies), `PATCH /sew-posts/:id/reopen`, `closedAt` + `acceptedBidId` on the
  resource, and a derived `state` (`open|closed|awarded`).
- **§8.a / §29.z — clientAvatarUrl on sew posts** — 2026-07-09, `28a67d6`. Live
  projection from the author's profile (Option A).
- **§8.e — `?hasVisuals=true`** on `/sew-posts` + `/sew-posts/preview` — `28a67d6`.
- **§29.x — targetGender** on designs / market listings / sew posts — `28a67d6`.
  Accepted on write, projected on read; Design keeps legacy `audience` coherent.
- **§29.zz — Notification `topic`** (+ `?topic=` filter + `POST
  /notifications/topic/:topic/mark-read`) — `28a67d6`. Defaults to `type`.
- **Tailor listings management** (partial) — `28a67d6`. `view_count`
  (Design+Catalog), `archived` + `POST /{designs,catalogs}/:id/{archive,unarchive}`,
  catalog `bookmarkCount` shape. DELETE `/catalogs|/designs/:id` already existed.

### Still open after the 2026-07-09 reconciliation
- **§29.y** — `imageUrl` on MarketplaceOrderLine (FE has a placeholder fallback).
- **§8.b (picked-for-you)** — `GET /me/picks` personalised rail (not built).
- **§8.f** — dedicated `GET /rewards/store` (catalog exists, but only nested in
  `GET /me/gamification/config` → `store`).
- **Round 8 delivery** — mostly shipped (`promisedDate`, `deliveredDate`,
  `deadlineState`, `reliabilityScore`); naming drift (`graceDays`/`finalDeadline`
  vs `hardStopDate`) and the sweep only *counts* overdue, doesn't persist a breach.
- **Listings** — `viewCount`/`bookmarkCount` on Catalog are shape-only (catalog
  bookmarking isn't modelled); no per-catalog engagement source yet.

---

## How to use this file

- **Frontend dev** adds items here when they discover something the backend doesn't support.
- Each item should have: symptom (what we saw), why (root cause when known), and a concrete fix suggestion.
- **Backend dev** moves items to ✅ Done with date + commit reference when verified.
- Keep entries terse but specific enough that a backend engineer who hasn't read the conversation can act on them.
