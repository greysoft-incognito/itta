# Backend TODO

Contracts the frontend needs from itta-api. **Live items only** — anything the
2026-07-09 reconciliation confirmed shipped was pruned on 2026-08-21 to keep
this file scannable; `git log -p BACKEND_TODO.md` has the full history,
including the ✅ Done list and the Round 2/3-5/10 planning notes.

Pruned as delivered: §4 (fashion-id resolver), §8.c (cart), §8.d + §8.m +
rental-terms versioning (rentals incl. damage claims), §8.g (demo stub),
§8.h (gamification), §9–§11 (measurement profiles), §12–§16 + §20 + §24
(frontend-stance notes, never backend asks), §17–§18 (KYC + gates — now
Arkyc-driven, see §8.w for what is still owed), §19 + §25 (tailor payouts), §21–§24 (seller pipeline — restored 2026-08-21
on a stale code comment, then re-pruned 2026-08-22 once the routes were
probed and found to exist), §26–§28 (curator + designers).

Ordering: 🔴 blockers, then ⚠ priority, then the rest newest-first.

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

## 📍 Route reality check (probed 2026-08-22)

An unauthenticated request distinguishes a registered route from a missing
one without needing credentials: **401 = exists and is auth-gated, 404 =
not there.** Controls confirmed the method (`/me/cart` 401, a nonsense path
404). Anyone can re-run it; it is read-only and touches nothing.

| Route                                             | Status | Meaning                                   |
| ------------------------------------------------- | ------ | ----------------------------------------- |
| `/me/seller/orders`                               | 401    | **EXISTS**                                |
| `/me/seller/balance`                              | 401    | **EXISTS**                                |
| `/me/seller/payouts`                              | 401    | **EXISTS**                                |
| `/notifications/unread-count`                     | 401    | exists (user-scoped, see §8.v)            |
| `/designs/:id/archive`                            | 404    | **MISSING** (all path variants tried)     |
| `/catalogs/:id/archive`                           | 404    | **MISSING**                               |
| `/me/shipments`, `/me/rider`, `/delivery/pricing` | 404    | missing — §8.z unbuilt, as expected       |
| `/orders/:id/measurements`                        | 401    | **EXISTS** as of 2026-09-08 (§8.aa built) |

Consequences:

1. **§21–§24 (seller storefront/fulfilment/payouts/tier) are DELIVERED** and
   have been pruned again. They were restored on 2026-08-21 because
   `seller-orders.ts` and `seller-payouts.ts` said "Backend status: endpoints
   not landed" — those comments were STALE and have now been corrected in
   the code. The 2026-07-09 reconciliation note was right.
2. **Tailor listing archive/unarchive do NOT exist**, contrary to that same
   reconciliation note. See the new §8.ab.

⚠ A 401 proves the route is REGISTERED, not that it behaves correctly. These
rows retire "does it exist"; they say nothing about whether the response
shape matches what the frontend expects.

## ⚠ Open — Priority (scoping correctness)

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
/me/\* resource for user-vs-profile scoping (cart, wishlist/follows,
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

| Resource                                    | Scope                     | Backend must…                                                                                                                                                                                                             |
| ------------------------------------------- | ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| KYC tier + PersonIdentity                   | PERSON                    | carry over on profile link (this section)                                                                                                                                                                                 |
| Payment methods (/me/payment-methods)       | PERSON                    | ignore the profile header — one vault per human                                                                                                                                                                           |
| Addresses (/me/addresses)                   | PERSON                    | ignore the profile header                                                                                                                                                                                                 |
| Measurements                                | PERSON                    | body data follows the human (tailors read via orders)                                                                                                                                                                     |
| Account security (email/password/2FA/phone) | PERSON                    | already user-level ✓                                                                                                                                                                                                      |
| Notifications                               | PROFILE                   | scope stream + read-all + unread-count (§8.v)                                                                                                                                                                             |
| Cart (/me/cart)                             | PROFILE (client activity) | confirm keying (local-only today; client-role UI)                                                                                                                                                                         |
| Wishlist/hearts + follows                   | PROFILE                   | confirm attribution uses the header — the frontend mirror is now bucketed per profile                                                                                                                                     |
| Recent-design views                         | PROFILE                   | local-only today; frontend now bucketed per profile                                                                                                                                                                       |
| Sew orders (GET /orders)                    | PROFILE ⚠ HIGH RISK       | ONE path serves BOTH the client's orders page and the tailor's jobs list — confirm the X-Itta-Profile header (not just the auth user) decides which side's orders return, this is the same shape that broke notifications |
| Rentals / payouts / rental-items            | PROFILE                   | paths are role-namespaced (/me/rentals, /me/tailor/_, /me/seller/_) ✓ verified clean                                                                                                                                      |
| Sew posts (mine)                            | PROFILE                   | listByClient(clientId) is explicitly id-scoped ✓ verified clean                                                                                                                                                           |
| Gamification (coins/streak/quests)          | PROFILE by default        | confirm keying — flag if product wants one shared balance                                                                                                                                                                 |

## 🟡 Open — Important

### 8.ag Diaspora market: season + diaspora tags on designs, shipping on sew requests (new — 2026-11-15)

**What it is.** A separate market for clients living abroad (`/diaspora` in
the app). It shows only the designs a tailor or curator marked as available
to the diaspora, split into Winter and Summer sections. The client opens a
design, taps "Request this design", picks the country to deliver to, and the
normal direct sew request goes to the tailor. Prices stay in NGN; the tailor
adds international shipping when they quote. No new payment or currency work.

**The frontend is built and shipped behind this contract.** Nothing breaks
today (the new fields are ignored), but the market is EMPTY until items 1–3
land, because the frontend only shows designs the server returns with
`diaspora: true`.

**1. Two new fields on `Design`**

| Field      | Type                                         | Default | Notes                                    |
| ---------- | -------------------------------------------- | ------- | ---------------------------------------- |
| `diaspora` | boolean                                      | `false` | Listed in the Diaspora market.           |
| `season`   | `'winter' \| 'summer' \| 'all-season'`, null | `null`  | Only meaningful when `diaspora` is true. |

- Accept both on `POST /designs` and `PUT /designs/:design` (add to the
  validation whitelist — today they are silently dropped). The frontend sends
  `diaspora: false, season: null` when the tailor switches it off.
- If `diaspora` is true and `season` is missing, store `'all-season'`.
- Return both on **every** design payload (`DesignResource`: index, show,
  trending, related, catalog designs). The design page uses `diaspora` to show
  "Ships abroad" and to start a diaspora sew request.

**2. Filters on `GET /designs`**

- `?diaspora=true` → only `diaspora = true` designs.
- `?season=winter` or `?season=summer` (sent together with `diaspora=true`)
  → that season **plus** `all-season`. No `season` param → every season.
- Must combine with the existing `search`, `page`, `perPage` and the
  archived/premium rules. Promoted-first ordering can stay as it is.

The frontend already sends these params. Unknown params are ignored today, so
the request currently returns the whole catalogue and the frontend filters it
down to nothing; once the server filters, that client-side filter becomes a
no-op and can be removed.

**3. Curator submissions carry the same tags**

- Accept `diaspora` (boolean) and `season` (same enum, nullable) on
  `POST` and `PATCH /me/curator/submissions`, return them on
  `CuratorSubmissionResource`, and copy them onto the public `Design` when a
  submission is approved (same as `targetGender` today).

**4. `shipping` on direct sew requests**

`POST /sew-requests` now includes, for diaspora orders only:

```json
"shipping": { "international": true, "country": "United Kingdom" }
```

- `country` is a display name from the app's list (United Kingdom, United
  States, Canada, Ireland, Germany, France, Netherlands, Italy, United Arab
  Emirates, Australia, South Africa, or `"Other"`). Say if you would rather
  have ISO codes and we will switch.
- Store it on the request and return it on both the client payload
  (`GET /sew-requests`, `GET /sew-requests/:id`) and the tailor inbox payload,
  so the tailor sees where the piece is going before quoting.
- Stopgap already live: the frontend also prefixes the request `notes` with
  a line starting `[Diaspora order] Deliver to <country>.` so tailors can see
  it today. **Tell us when
  `shipping` is returned and we will drop the notes line and show it as a
  proper field in the tailor inbox.**

**Questions for the backend team**

1. Should a diaspora listing need admin approval before it goes live, or is
   the tailor's own tag enough? The frontend assumes the tag is enough.
2. Delivery pricing (§8.z) is Nigeria-only. For now the tailor quotes
   shipping inside their price. Is a proper international shipping quote
   planned, or should it stay tailor-quoted?
3. When an order is created from a diaspora request, the delivery address
   will be outside Nigeria. Does address validation allow that today?

Frontend position meanwhile: when a tailor switches the Diaspora option on and
the saved design comes back without `diaspora: true`, the toast says "Diaspora
market listing is not available yet" rather than pretending it is listed.

### 8.ae Does editing a rejected curator submission resubmit it? (new — 2026-08-22)

The curator loop is: submit -> moderator reviews -> fix -> resubmit. The
frontend gated edit/withdraw on `status === 'pending'`, so a REJECTED
submission displayed the moderator's feedback and offered no way to act on
it — the only recourse was building a fresh submission and re-uploading
every image. Fixed 2026-08-22: rejected submissions now offer "Edit and
resubmit" and "Remove from library".

**Confirm the server semantics**, because the frontend cannot:

1. Does `PATCH /me/curator/submissions/:id` ACCEPT a submission whose status
   is `rejected`, or does it 409/403? If it rejects the edit, the button we
   just added is a dead end again and we will hide it instead.
2. If it accepts, does the status return to `pending` and re-enter the
   moderation queue? If it does NOT, a curator will fix the feedback, save,
   and sit looking at a submission still marked rejected with no idea
   whether anyone will look at it again.
3. Should `rejectionReason` be cleared on resubmission, or kept as history?

Frontend position meanwhile: the success toast says "Submission updated"
rather than "Resubmitted for review", because we cannot yet promise the
second. Tighten the copy once (2) is confirmed.

### 8.ad Seller storefront is unreachable from a product (new — 2026-08-22)

The seller endpoints are live and good — `/sellers`, `/sellers/:id`,
`/sellers/:id/reviews`, `/sellers/handle/:handle` all 200 with real data.
A public storefront now exists at `/sellers/:id` (built 2026-08-22).

Two gaps stop it being useful:

1. **`MarketProduct` carries no `sellerId`.** The payload has `sellerName`
   and `sellerLocation` — strings. So a buyer looking at a product cannot be
   linked to the seller who stocks it, which is the single most valuable
   route into a storefront. **Add `sellerId` (and `sellerUsername` if you
   want pretty `/sellers/@handle` links) to the marketplace listing
   resource.** The page is built and waiting.

2. **`/marketplace` ignores a seller filter.** `?sellerId=` and
   `?providerId=` both return the unfiltered set (109 of 109, verified
   2026-08-22), and `MarketFilters` has no such field. So a storefront
   cannot show the seller's own range. **Add `sellerId` to the marketplace
   list filters.** The storefront currently says plainly that browsing one
   seller's range isn't available and points at the marketplace — it does
   NOT render an empty grid, which would read as "this seller stocks
   nothing".

Also worth deciding: the seller payload returns `following: false`, but the
follow graph only covers tailors and clients (`/tailors/:id/follow`,
`/clients/:id/follow`). Either add `/sellers/:id/follow` or drop the field —
right now it promises a capability that has no endpoint.

### 8.ab Tailor listing archive / unarchive — ⚠ NOT A CODE GAP, A DEPLOY GAP (2026-09-08)

The 2026-07-09 reconciliation lists `archived` +
`POST /{designs,catalogs}/:id/{archive,unarchive}` as shipped. Probed
2026-08-22: **404 on every variant** — `/designs/:id/archive`,
`/me/designs/...`, `/tailor/designs/...`, `/me/tailor/designs/...`, and the
`unarchive` counterpart. `DELETE /designs/:id` could not be probed safely
(no destructive calls against production), so its status is unknown.

This matters because the tailor UI used to fake it: archive/delete wrote to
localStorage and toasted "Design deleted" while the listing stayed live in
the marketplace and returned on any other device.

Fixed frontend-side 2026-08-22 (`useListingLifecycle`): the real endpoint is
called first, and when it 404s the listing is hidden locally with a WARNING
toast saying it is hidden on this device only and still visible to clients.
Honest, but a curated shop window that only exists on one phone is not the
feature a tailor wants.

**Needed:** `POST /designs/:id/archive` + `/unarchive`, the same for
catalogs, an `archived` flag on the resources, and confirmation of whether
`DELETE` is supported. The frontend is already wired and will pick them up
with no further change.

**Correction (2026-09-08): these routes exist and are on `main`.** All four are
registered in `src/routes/marketplace.ts` (`/designs/:design/archive`,
`/unarchive`, and the `catalogs` pair), added by `28a67d6` on 2026-07-09 —
which is an ancestor of `origin/main`, so the code is pushed. The 404s probed on
2026-08-22 mean **the deployed environment is running a build older than
2026-07-09**, not that the endpoints were never written. Nothing to build here:
**deploy, then re-probe.** Worth re-probing the rest of this file's 404s for the
same reason before anyone builds against them.

### 8.ac `GET /designs/:id` 500s on a malformed id — ✅ FIXED (2026-09-08)

Probing with a non-UUID id (`/designs/probe`) returns **500**, not 404. Any
bad or stale design link therefore reads to the user as "Server error,
please try again later" instead of "not found" — and the frontend cannot
tell a genuinely broken server from a bad id, because `isServerGap()`
treats both as a server gap. Should be a 404. Worth checking the other
`show` routes for the same pattern.

**Fixed 2026-09-08.** Ids are uuids, so a non-uuid segment made Postgres raise
22P02 (`invalid_text_representation`) rather than match no row, and that
rendered as 500. Handled once in `src/core/invalid-id.ts`, registered between
the router and the framework's error handler — so **every** `show` route is
covered, not just designs. (`after` middleware could not do it: it is applied
before the routes are bound, so an error handler there never fires.) Covered by
`tests/malformed-id-http.test.ts`.

### 8.aa Tailors cannot see client measurements — ✅ BUILT (2026-09-08)

The product's promise to clients, verbatim from onboarding:

> "Only **your booked tailor** sees your measurements."

No such path exists. Not partially — at all:

- `TailorInboxItem` carries `measurementProfileLabel` (a name) and
  `measurementCompletion` (a PERCENTAGE). Never a value.
- `Order` has no measurement field of any kind.
- `measurementsApi` is entirely self-scoped (`GET /measurements`) and is
  called only by the client's own `stores/measurements.ts`. A tailor hitting
  it would get their OWN measurements.
- `TailorJobDetailPage` — the screen a tailor actually sews from — does not
  mention measurements once.

So a tailor accepts a bespoke commission and has no way to learn the body
they are sewing for. "Measure once, sew anywhere" is the pitch; today the
measurements reach nobody but the client.

#### What is needed

A provider-scoped read, authorised by the working relationship rather than
by ownership:

```
GET /orders/:order/measurements          # the tailor on THIS order
GET /tailor/inbox/:request/measurements  # optional, see Q1 below
->  { profileLabel, unit: 'cm'|'in', completion,
      zones: [{ category, values: { [zone]: number } }],
      capturedAt, estimatedZones?: MeasurementZone[] }
```

Authorisation must be the relationship, not the role: the tailor assigned to
that order, and nobody else. A tailor must never be able to enumerate a
client's profiles, only read the one attached to work they hold.

Reuse the existing 26-zone grouped shape from `PATCH /measurements/:id/zones`
so the frontend can render it with the components that already exist.

Flag which zones came from the photo-estimate flow rather than a tape
(`estimatedZones`) — a tailor cutting expensive cloth should know which
numbers were estimated. Related: §8.n.

#### ✅ Answered 2026-09-08, and shipped

1. **When?** On ACCEPT, plus a coverage summary at request time.
2. **How much?** The full 26-zone set. Garment-scoped was rejected — the
   garment→zone mapping does not exist and a tailor wants adjacent zones.
3. **Incomplete profile?** Released with gaps marked, estimated values flagged.
4. **Client control?** Visibility plus auto-expiry. No manual revoke: revoking
   mid-commission strands a tailor who has already cut cloth.

#### What shipped

```
GET /orders/:job/measurements                              # full, on accept
GET /tailor/inbox/:directSewRequest/measurements/summary   # coverage, no values
GET /me/measurements/access                                # who holds mine
```

The full read returns `{ profileLabel, unit, completion, source, capturedAt,
zones: [{ category, values }], missingZones, estimatedZones }`. `source` is
`snapshot` when the order came from a direct request (the immutable copy taken
at request time, which is what both sides agreed) and `live` otherwise.

Authorisation is the working relationship, not the role: only the order's
`providerId`, and only while the order is `active` or `disputed`. **That is the
auto-expiry** — access is derived from order state, so there is no grant to
revoke and none can outlive the work. The client is refused this route too; they
already own `/measurements`.

See API_ROADMAP Phase 19 for the full rationale.

#### Frontend position meanwhile (shipped 2026-08-22)

The tailor UI now says plainly that measurement VALUES are not available in
the app yet, on both the request and the job screens, instead of showing a
ruler icon and a "Complete" chip that imply the numbers are in hand. No
fabricated values, no placeholder zones.

**Resolved 2026-09-08.** Both notices are gone. The job screen renders the real
values through `TailorMeasurementPanel.vue` — grouped by region, `est` badges on
estimated numbers, and a named list of unmeasured zones rather than a bare
percentage. The request screen shows per-region coverage and says the values
arrive on accept.

One correction worth recording: the frontend had been sending
`estimated: { zone: 'high' | 'low' }` on zone writes all along. The first cut of
the backend specified `estimated: string[]` and would have silently dropped it —
the backend was corrected to the frontend's shape, not the other way round, and
the confidence now reaches the tailor (a `low` estimate is a stronger warning
than a `high` one to someone about to cut). §8.n storage is therefore complete,
not awaiting a frontend change.

### 8.x Awarded sew post should name its order (new — 2026-08-21)

Accepting a bid creates an order, but nothing links back to it: `Bid`,
`SewPost` and `Order` all lack the other's id (`Order.sewRequestId` is the
sew-request id, not the post id). So the "awarded" post's action sheet can
only push the user at `/orders` and let them find it — the button now reads
"Find order" rather than "View order" because that is the honest label.

Ask: return `orderId` on the accepted `Bid` (and/or `orderId` on a `SewPost`
once awarded). One field turns a list-and-hunt into a direct link.

Also related: `POST /bids/:bid/accept` is typed `{ bid, order: Order | null }`.
The frontend used to bail out silently when `order` came back null, which made
the app's primary conversion action look like it did nothing. It now handles
the null case honestly, but please confirm whether null is ever legitimate —
if the order is always created synchronously, tighten the contract to
non-null and we will simplify.

### 8.y Direct sew requests need the provider on the payload (new — 2026-08-21)

`GET /sew-requests` (the client's outgoing direct commissions) returns
`SewRequest` carrying `providerId` but no provider NAME or avatar. The new
"Direct" tab in My requests therefore lists a request without being able to
say who it went to — it can only offer a "View tailor" link.

Ask: hydrate `providerName` (+ `providerAvatar`/initials) on the
`SewRequest` payload, the same snapshot treatment `Bid` already gets.

Context: these endpoints (`list`, `cancel`) existed but had ZERO frontend
callers — a client could commission a tailor and the request then vanished
from their view entirely. That surface now exists, so the payload gap is
user-visible.

### 8.z Delivery infrastructure — Itta rider network — ✅ BUILT, ⚠ UNPUSHED (2026-09-08)

**Status 2026-09-08.** The whole P18 rider/delivery domain is built in
`itta-api` — `src/routes/delivery.ts` carries the rider surface
(`/me/rider`, availability, offers, active, history, earnings) and the shipment
commands (`accept`, `decline`, `pickup`, `deliver`, `fail`). It is **8 commits
ahead of `origin/main` and unpushed**, so nothing is deployed and the frontend's
delivery surfaces — which ARE on `origin/master` — are running against an API
that exists on one machine. Pushing `itta-api` is the highest-value next action
in this file.

**Product decision (2026-08-21):** Itta operates its OWN riders for local
journeys. Scope for v1 is every LOCAL leg — the sew job and the rental round
trip. Interstate marketplace parcels stay self-declared for now.

Today there is no delivery actor at all: the tailor ticks "delivered", the
renter ticks "returned", `trackingNumber` is write-only (absent from
`MarketplaceOrder`, rendered nowhere), and the client's "Dispatched / In
transit" steps have no events behind them. This section replaces all of that.

#### The model

One **Shipment** = one physical journey: an item, a pickup, a dropoff, one
accountable party. Frontend types are live in `src/types/domain.ts`
(`Shipment`, `ShipmentParty`, `ProofOfDelivery`, `ShipmentEvent`, `Rider`).

```
Shipment {
  id, fashionId: ITT-S-….          // the code the two parties read aloud
  leg: fabric-to-tailor | garment-to-client
     | rental-out | rental-return | parcel-to-buyer
  provider: itta-rider | self-declared | third-party
  status: draft → unassigned → assigned → picked-up
                → in-transit → delivered | failed | cancelled
  orderId? | rentalId? | marketplaceOrderId?   // exactly one
  itemSummary                                   // what the rider is carrying
  pickup, dropoff: ShipmentParty  { role,id,name,phone,address,directions }
  rider?: ShipmentParty
  riderFee, distanceKm?, dueBy?
  proofPickup?, proofDropoff?: ProofOfDelivery
  failureReason?, events[]
}
```

`provider` is the seam that keeps this open-ended. Adding a courier later is a
third provider, NOT a re-cut of the order state machine. Please keep it.

#### Who creates a shipment, and when

| Leg                 | Created when                                 | Offered to riders by      |
| ------------------- | -------------------------------------------- | ------------------------- |
| `fabric-to-tailor`  | marketplace checkout sets `shipToProviderId` | seller, once packed       |
| `garment-to-client` | order reaches the final sewing milestone     | tailor, when ready        |
| `rental-out`        | rental booking is paid                       | owner                     |
| `rental-return`     | rental end date reached                      | renter                    |
| `parcel-to-buyer`   | marketplace checkout with `addressId`        | n/a — self-declared in v1 |

Create them in `draft` and let the holding party call `request-pickup`. Do NOT
auto-offer: the item is often not physically ready when the record is.

#### Endpoints needed

Counterparty-facing:

- `GET  /me/shipments` — profile-scoped, filters `status|leg|city`, paginated
- `GET  /shipments/:id` — both counterparties + the assigned rider only
- `GET  /orders/:order/shipments`, `GET /me/rentals/:rental/shipments`
- `POST /shipments/:id/request-pickup` — draft → unassigned
- `PATCH /shipments/:id/cancel` — only before `picked-up`

Rider-facing:

- `GET  /me/rider` · `PATCH /me/rider/availability` `{online}`
- `GET  /me/rider/offers` — online riders only, matched on city + vehicle
- `GET  /me/rider/active` — the one run they hold, or null
- `GET  /me/rider/history` · `GET /me/rider/earnings`
- `POST /shipments/:id/accept` — **409 when another rider won the race.**
  Return a human message; the app shows it and refreshes the offer list.
- `POST /shipments/:id/decline` `{reason?}`
- `POST /shipments/:id/pickup` `{photos[],recipientName?,note?,lat?,lng?}`
- `POST /shipments/:id/deliver` — same body
- `POST /shipments/:id/fail` `{reason,photos[]}`

Ops/admin:

- `GET  /admin/shipments` — the dispatch board, `unassignedOnly` filter
- `POST /admin/shipments/:id/assign` `{riderId}` · `.../unassign` `{reason}`
- `GET  /admin/riders` · `GET /admin/riders/:id`
- `POST /admin/riders` — **provisioning only; riders never self-register**
- `PATCH /admin/riders/:id/active`

#### Rules that matter

1. **One live run per rider** in v1. `accept` 409s if they already hold one.
2. **Proof photos are REQUIRED on `rental-out` and `rental-return`** — the
   deposit and damage-claim window turn on condition-at-handover, so both ends
   need evidence. Optional on the other legs. Enforce server-side; the
   frontend enforces it too (`proofPhotosRequired()` in `utils/shipments.ts`).
3. **`riderFee` is a COMPONENT of the customer's `shippingFee`**, not a
   separate charge: `shippingFee = riderFee + platformFee`. See the pricing
   section above for the formula and the per-leg payer table.
4. **`delivered` must be event-backed**, not derived. The client timeline now
   renders real events; if you can't emit `picked-up` / `in-transit`, say so
   and we will collapse the steps rather than fake them again.
5. **Address has optional `lat`/`lng`.** Nigerian addresses are frequently
   descriptive, so a rider must be able to work from text + phone alone.
   Never make coordinates a requirement.
6. **`DisputeParty` now includes `rider` and `seller`** — a delivery failure
   has to be pinnable on whoever caused it. `late-delivery` and `no-show`
   already exist as categories.
7. **`NotificationKind` gains `delivery`.** Each side wants: rider assigned,
   collected, delivered, failed.

   ⚠ **`href` on a delivery notification must point at the ORDER or RENTAL,
   not the shipment** — except for the rider, who gets `/shipments/:id`.
   There is no per-shipment page for a client, tailor or seller; they see the
   run inside the record it belongs to. `resolveActivityHref` currently
   renders a `/shipments/:id` row non-clickable for non-riders rather than
   404ing, but that is a fallback, not the intent.

8. **Advance the sewing milestone when a garment pickup is requested.** With
   a rider network, a garment being collected implies sewing is finished, but
   the milestone can still read `sewing-in-progress`. The frontend
   deliberately does NOT infer this — deriving state from adjacent signals is
   exactly what the timeline rewrite removed — so the backend should move it.

#### Delivery pricing — the money layer

**The rule:** what the customer pays CONTAINS what the rider earns.

```
shippingFee (customer)  =  riderFee  +  platformFee (Itta's margin)
```

The formula, mirrored in `src/utils/delivery-pricing.ts`:

```
distanceFee = perKmRate × max(0, km − includedKm)
runSubtotal = baseFare + distanceFee + sizeSurcharge[size]
riderFee    = clamp(runSubtotal × surge, minRiderFee, maxRiderFee) × runs
platformFee = max(minPlatformFee, riderFee × platformRate)
shippingFee = roundUp(riderFee + platformFee, roundingStep)
```

Clamping is PER RUN and then multiplied, so a rental round trip isn't
squeezed under a single-run ceiling.

**RATES ARE SERVER-OWNED.** They vary by city and must change without a
frontend deploy, so:

- `GET  /delivery/pricing` → the rate card for the caller's city
  (`DeliveryPricingConfig`: baseFare, includedKm, perKmRate, zoneKm,
  sizeSurcharge, surgeMultiplier, min/maxRiderFee, platformRate,
  minPlatformFee, roundingStep, currency).
- `POST /delivery/quote` → the **authoritative** figure. Body:
  `{leg, fromAddressId?, toAddressId?, fromPartyId?, toPartyId?, size?, zone?, roundTrip?}`.
  Response is the full breakdown so the UI can show "how is this calculated".

The frontend computes an identical estimate locally for pre-quote display
and marks it `authoritative: false`. **Never charge a client-computed
figure** — it is display only. The server must re-quote at charge time.

**Distance degrades, it doesn't fail.** Nigerian addresses are frequently
descriptive, so the ladder is `geo` (both ends geocoded) → `zone`
(same-area / cross-town / outskirts banding) → `flat` (floor price). A run
must always be quotable, even with no coordinates at all.

Sanity check against the placeholder rates (real values are yours to set):

| Scenario                             | Rider  | Itta | Customer |
| ------------------------------------ | ------ | ---- | -------- |
| Same area, small (2km)               | ₦600   | ₦150 | ₦750     |
| Cross-town, small (8km)              | ₦1,220 | ₦244 | ₦1,500   |
| Cross-town, large (8km)              | ₦1,720 | ₦344 | ₦2,100   |
| Outskirts, small (18km)              | ₦2,420 | ₦484 | ₦2,950   |
| Rental round trip, cross-town medium | ₦2,840 | ₦568 | ₦3,450   |

#### Who pays for each leg — TWO LEGS HAVE NO PAYER TODAY

| Leg                            | Payer                                   | Field                                                     | Status                       |
| ------------------------------ | --------------------------------------- | --------------------------------------------------------- | ---------------------------- |
| `fabric-to-tailor`             | buyer, at marketplace checkout          | `MarketplaceOrder.shippingFee`                            | exists                       |
| `parcel-to-buyer`              | buyer, at marketplace checkout          | `MarketplaceOrder.shippingFee`                            | exists                       |
| `garment-to-client`            | client, quoted+locked at bid acceptance | **`Order.deliveryFee` + `Order.deliveryAddressId` (NEW)** | added FE-side, needs backend |
| `rental-out` + `rental-return` | renter, one round-trip charge           | **`Rental.deliveryFee` (NEW)**                            | added FE-side, needs backend |

`Rental.deliveryFee` is NOT part of `deposit` — it is never refunded, and it
covers both runs as a single round-trip quote.

⚠ **`MarketplaceOrder.shippingFee` is currently charged with no carrier
behind it.** Once riders carry `fabric-to-tailor`, that fee must resolve to a
real quote and split into `riderFee` + `platformFee` like everything else.

#### `garment-to-client` — quote timing (DECIDED 2026-08-21)

**Quote and lock at bid acceptance.** The client sees one delivery figure at
the moment they commit, and that is the figure charged.

⚠ **A sew order has NO delivery address today** — not on `SewRequest`, not on
`Order`, and the acceptance flow only collects a hard-stop date. Nothing can
be delivered or quoted without one, so:

- **`Order.deliveryAddressId` (NEW)** plus a snapshot of the address at
  acceptance (people move; the run must use what was agreed).
- The frontend collects it in the existing hard-stop sheet at acceptance —
  the client is already being interrupted there, so it costs one field.
- `POST /bids/:bid/accept` gains `{ hardStopDate, deliveryAddressId }` and
  should return the order with `deliveryFee` already quoted and stamped.

Rules that follow from locking the price:

1. **Re-quote ONLY when the client changes the delivery address** — the one
   variable they control. Show the delta and require confirmation before it
   applies. Never silently reprice.
2. **Itta absorbs rate/surge drift** between acceptance and pickup. A sew job
   runs for weeks; do not chase a client for a small difference. That risk is
   what `platformFee` is for. Beyond a tolerance band (suggest 25%), flag it
   on the dispatch board for ops rather than charging anyone.
3. **Cancellation refunds `deliveryFee` in full** if the garment never
   shipped. The money is collected weeks before the run; if no rider ever
   rode, none of it is earned — not the rider's share, not Itta's margin.
   This is separate from any dispute over the sewing fee itself.

Rejected alternatives, recorded so they don't come back:

- _Quote at pickup:_ a surprise bill weeks later, on a card that may have
  since failed — leaving a finished bespoke garment with the tailor, a rider
  on site, and no payment. Worst failure mode in the system, and it lands on
  the tailor.
- _Flat allowance inside the bid:_ tailors would price delivery before
  knowing the destination, so they pad it and lose bids; and it makes the
  tailor pay the rider out of their sewing fee, which is a direct incentive
  to bypass the rider network entirely.

#### Knock-on changes elsewhere

- **A finishing / QA milestone, if you want one.** The client timeline used
  to render "Finishing & quality check" with no event behind it — it flipped
  to done off the delivered milestone, so it could never read as in-progress
  and only restated its neighbours. Removed 2026-08-22. If tailors should be
  able to signal "finished, doing final checks", that needs a real
  `MilestoneStage`; we will not re-derive it.

- `MarketplaceOrder` should carry `trackingNumber` + `carrier` for the
  self-declared parcel leg (supersedes the write-only field noted earlier).
- §8.r (materials/dispatch timeline events) is **absorbed by this**: the
  `fabric-to-tailor` shipment IS the materials event source.
- §8.s (client confirm-received) still matters for the self-declared parcel
  leg, but a rider-carried `garment-to-client` delivery is evidenced by
  proof-of-delivery instead.

#### Please also provision

A demo rider (`rider@itta.demo.ng`) alongside the existing demo accounts, so
the rider app can be exercised the way client/tailor/seller already are.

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

**Widened 2026-08-22 — this is not just a missing chip. Auditing the
direct-request seam found the whole channel loses what it collects:**

1. **Reference photos were never collected at all.** The client picks
   "Upload reference photos", the review screen said "(to be uploaded
   next)" — and there was no next step. `buildDesignReference()` returned
   `{ kind: 'upload' }` with no photos. FIXED frontend-side: the flow now
   uploads them and sends `designReference.photos` (media ids). **The
   backend must persist them on the request and expose them on the inbox
   item**, or a client's reference pictures still die at the boundary.
2. **The catalog path still has no design.** Choosing a catalog without a
   preselected design submits `{ kind: 'catalog' }` with no `designId`, and
   the copy used to say "will choose during chat" — but pre-acceptance chat
   is explicitly not supported anywhere in the product. Copy corrected to
   say they'll agree it directly. If this path is meant to be usable, it
   needs either a catalog picker in the flow or a real pre-acceptance
   channel — a product decision, not a bug fix.
3. **The tailor's reply reaches nobody.** `PATCH /tailor/inbox/:id/reply`
   stores `replyMessage` and the tailor UI used to toast "Questions sent to
   the client". `SewRequest` has NO reply field and the client has no
   surface for it, so the message is recorded and shown back to the tailor
   only. Copy corrected to "Questions saved to this request".
   **Needed:** surface the tailor's reply on the client's `SewRequest`
   (e.g. `providerReply` + `providerRepliedAt`) so the Direct tab can show
   it, and notify the client. Without this, the one pre-acceptance
   communication channel in the product is one-way into a void.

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

### 8.o Followers list endpoint (new — 2026-07-09)

The profile's Followers/Following stats now open a follows drawer.
Following hydrates from `GET /me/following` (id lists) + the detail
endpoints. Followers has NO list endpoint — the drawer currently shows
`followerCount` with a placeholder.

**Need:** `GET /me/followers` returning pre-hydrated rows:
`{ data: [{ id, role: 'client'|'tailor', name, avatarUrl?, location? }] }`
(paginated). Bonus: pre-hydrate `/me/following` the same way so the
frontend can drop its N+1 detail fan-out.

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
  heroBg?: string; // CSS gradient fallback
  tagLabel?: string; // "Spotlight" / "Flash Sale" / "Editor's Pick"
  tagTone?: 'gold' | 'coral' | 'teal';
  items: CollectionItemRef[];
  relatedSlugs?: string[]; // sister collections
  expiresAt?: string; // ISO; when set the page renders a countdown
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

| Endpoint        | Purpose                       | Notes                                                                                                                                      |
| --------------- | ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `GET /me/picks` | Personalised marketplace rail | Returns up to ~12 items mixing `Design[]` and/or `MarketProduct[]`. Same envelope `{ data: T[] }`. Server picks the mix per signals below. |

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

### 29.y MarketplaceOrderLine should carry an image URL

`MarketplaceOrderLine` (returned on `GET /marketplace-orders/:id`) has `name`, `variant`, `unitPrice` etc. but no `imageUrl` field. The purchase detail page now renders a 56×56 thumbnail per line so buyers can visually confirm what they ordered — without a real URL, the frontend falls back to a deterministic placeholder image keyed on the listing id (see `lineImage()` in `src/pages/shared/PurchaseDetailPage.vue`).

**Action:** Denormalise an `imageUrl` (or `images[]`) onto each line at the time the order is created — the source-of-truth listing image at purchase time, not the live one. Storing it on the line avoids N+1 lookups on order detail and survives if the listing is later delisted or has its image replaced.

---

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

### 29. Admin-side user provisioning

| Endpoint            | Purpose                             | Notes                                                                                                                                             |
| ------------------- | ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `POST /admin/users` | Provision a new account of any role | Body: `{ name, email, role: 'client'\|'tailor'\|'seller'\|'curator', location?, notes? }`. Returns `AdminUser`. Sends a temporary-password email. |

This is the only way a `curator` row gets created. The admin UI is at `/admin/users/new`; the role picker exposes all four roles. Backend should:

- Validate role against the same enum used everywhere (`'client' | 'tailor' | 'seller' | 'curator'`).
- Generate a strong temporary password, store hashed, email the cleartext to the user with a "must change on first login" flag.
- Require `users.manage` permission (already gated in the admin store).
- Audit-log the creation with the admin actor + role.

---

## 🟡 Carried forward (open, lower urgency)

### Delivery deadline + reliability (Round 8) — naming drift + no breach persisted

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

### Tailor listings management — catalog engagement counters are shape-only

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

### 8.af. `POST /me/uploads`: short-lived media URLs, slow large uploads

Found 2026-11-14 while fixing the sew-post photo step (the cropper was
opening underneath the flow, a frontend bug, now fixed). Uploads themselves
work (201). Two things worth a look:

1. **The returned `url` is a presigned R2 link with `X-Amz-Expires=1800`.**
   The frontend shows that URL as the thumbnail and keeps it in form state,
   so a user who sits on a form for more than 30 minutes sees broken
   thumbnails. Posts submit media **ids**, so nothing is lost, it only looks
   broken. Fix: return a stable public/CDN URL for `purpose: attachment`
   media, or a much longer expiry.
2. **Large uploads are slow.** A ~4 MB JPEG took 20 to 29 s end to end
   against api.itta.ng (one test, synthetic worst-case image). The frontend
   now caps the cropped export at 2000px a side. If the endpoint converts to
   WebP synchronously before responding, consider responding first and
   converting in the background (the resource already has `status: pending`).

## How to use this file

- **Frontend dev** adds items here when they discover something the backend doesn't support.
- Each item should have: symptom (what we saw), why (root cause when known), and a concrete fix suggestion.
- **Backend dev** deletes the item (or replies inline) once it ships — don't grow a ✅ Done list here again, git history is the record.
- Keep entries terse but specific enough that a backend engineer who hasn't read the conversation can act on them.
- New items get the next free §8.<letter>. Taken: n(photo-estimate), o, p, q, r, s, t, u, v, w, x, y, z, aa, ab, ac, ad, ae, af. Next: §8.ag.
