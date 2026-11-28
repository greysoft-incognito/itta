# Frontend TODO

Work the frontend owes on features whose backend has shipped. It is the mirror of
`BACKEND_TODO.md`: each item names the itta-api contract it builds on, so the
screens can be built without reading backend code. When an item ships, delete it
and note it in the commit; `git log -p FRONTEND_TODO.md` keeps the history.

Ordering: 🔴 blockers, then ⚠ priority, then the rest newest-first.

## ⚠ Open — Priority

### F.1 Connect a shop: share sizes with partner shops (new — 2026-11-28)

**Backend:** shipped in itta-api #20 (`main`), contract in itta-api
`docs/PARTNER_API.md`. **Admin:** the Partners screens (System → Partners) shipped
in itta #32, so partners such as Jumia can already be set up.

**What it is.** A client links a partner shop to their Itta measurements so
every item they see there is sized for them. The client creates a one-time code
in the app and pastes it into the shop. The shop then reads the client's sizes,
and their exact measurements only if the client allowed it. The client can
disconnect a shop at any time.

Build two client-side surfaces: a **Connect a shop** flow that issues the code,
and a **Who can see my measurements** page that lists and disconnects shops.

- Client role only; every route below is behind `auth` plus the client role.
- Users never pick a partner in the app. The code works with whichever shop it is
  pasted into.
- `measurementsApi.access()` already exists in `src/services/api/measurements.ts`
  but no page calls it yet. This item gives it a screen and adds the new
  `partners` field.

#### Entry points

- `MeasurementsListPage` (`client.measurements`): a "Connect a shop" action below
  the profile cards, and a "Who can see my measurements" row.
- `MeasurementEditPage`: a "Share this profile with a shop" action that preselects
  this profile.
- With no measurement profile, hide "Connect a shop" or point it at creating one
  (the backend returns 422 in that case).

#### Connect a shop (bottom sheet, `AppBottomSheet`)

1. **Profile:** default is "Always use my default profile" (send no
   `measurementId`). Users with more than one profile can pin a specific one.
2. **What to share:** two `AppToggle` rows.
   - "My sizes" (`sizes`), on by default. Helper: "Shops see your size, like M or
     EU 38, never your measurements."
   - "My exact measurements" (`measurements`), off by default. Helper: "For
     made-to-measure shops. They'll see every number you've saved." Turning it on
     shows a short confirm line before the code is created.
   - Disable the primary button when both are off.
3. **Create code:** `POST /measurements/link-codes`, then show the code step.

#### Code step (same sheet)

- The code large and monospaced, e.g. `ITM-7K4Q-2XWD`, with Copy and Share.
- A live countdown from `expiresAt` (15 minutes). At zero, swap to "This code
  expired" with "Get a new code".
- Instruction: "Paste this code in the shop's profile or size settings. It works
  once."
- The code is returned once: don't persist it. Closing the sheet means making a
  new one.
- No push or poll for "linked" in v1. "Done" closes the sheet and refreshes the
  access page.

#### Who can see my measurements (new page)

Suggested route `profile/measurements/access`, name `client.measurements.access`.
Load `measurementsApi.access()` and show two lists:

- **Tailors**, from `holders`: tailor name, order title, "Until this order is
  completed or cancelled". Read-only, because access ends on its own.
- **Shops**, from `partners`: partner name, chips for what they can see ("Sizes",
  "Exact measurements"), "Connected {since}", "Last used {lastUsedAt}" or "Not
  used yet". "Disconnect" behind a `ConfirmSheet` calls
  `DELETE /me/measurement-grants/:grantId` and removes the row.
- `AppEmptyState` when both lists are empty, with a "Connect a shop" button.

#### API contract

All three use the standard `{ status, message, code, data }` envelope.

| Call                                   | Body                                                                | `data` on success                                                  |
| -------------------------------------- | ------------------------------------------------------------------- | ------------------------------------------------------------------ |
| `POST /measurements/link-codes`        | `{ scopes: ('sizes' \| 'measurements')[], measurementId?: string }` | `{ code, scopes, expiresAt }` (201)                                |
| `GET /me/measurements/access`          | none                                                                | `{ holders: MeasurementHolder[], partners: MeasurementPartner[] }` |
| `DELETE /me/measurement-grants/:grant` | none                                                                | 204, no body                                                       |

Types to add next to `MeasurementHolder` in `src/services/api/measurements.ts`:

```ts
export type PartnerScope = 'sizes' | 'measurements';

export interface MeasurementLinkCode {
  code: string; // ITM-XXXX-XXXX, shown once
  scopes: PartnerScope[];
  expiresAt: string; // ISO, 15 minutes after creation
}

export interface MeasurementPartner {
  grantId: string;
  partnerName: string | null;
  scopes: PartnerScope[];
  measurementId: string | null; // null = follows the default profile
  since: string | null;
  lastUsedAt: string | null;
  expiresWhen: string;
}
```

`access()` changes from `{ holders }` to `{ holders, partners }`. Add
`createLinkCode(input)` and `revokePartner(grantId)` to `measurementsApi`.

| Status              | When                                         | Show                                                           |
| ------------------- | -------------------------------------------- | -------------------------------------------------------------- |
| 422                 | No measurement profile, or no scope chosen   | The server message, plus "Create a profile" for the first case |
| 404                 | Pinned profile not found (deleted elsewhere) | Reload profiles and ask the user to pick again                 |
| 429                 | More than 30 codes in a minute               | "Too many codes, try again in a minute"                        |
| 403 / 404 on revoke | Not the user's connection, or already gone   | Remove the row and refresh the list                            |

#### Edge cases

- Relinking the same shop replaces the earlier connection server-side, so a shop
  never appears twice.
- Deleting a pinned profile also ends that shop's connection. Refresh the access
  list after a profile delete.
- `partnerName` is typed nullable; show "A shop" if it is ever null.
- Show dates as relative times in the user's locale ("2 days ago").
- Never log the code or send it to analytics.

#### Done when

- [ ] "Connect a shop" is reachable from the measurements list, and from a profile
      with that profile preselected
- [ ] Sizes on and exact measurements off by default; the button is disabled with
      both off
- [ ] The code shows with copy, share and a countdown, and switches to an expired
      state at zero
- [ ] The access page lists tailors (read-only) and shops (with disconnect), with
      an empty state
- [ ] Disconnect confirms, calls the API, and removes the row
- [ ] The errors above show the listed message
- [ ] Demo mode (`utils/demo-account.ts`) returns a fake code and one fake shop, so
      the flow can be shown offline
