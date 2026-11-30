# Frontend TODO

Work the frontend owes on features whose backend has shipped. It is the mirror of
`BACKEND_TODO.md`: each item names the itta-api contract it builds on, so the
screens can be built without reading backend code. When an item ships, delete it
and note it in the commit; `git log -p FRONTEND_TODO.md` keeps the history.

Ordering: 🔴 blockers, then ⚠ priority, then the rest newest-first.

## Open

Found in the UI sweep of 2026-11-30. Each has backend support already; the
screens are missing or pretend.

### F.2 Two-factor: code step at log in

Account & security can turn two-factor on, but `LoginPage` rejects any login
whose response has `requiresTwoFactor` ("Two-factor sign-in is coming soon"),
so the account is locked out. Turning it on is blocked in the app until this
ships. Build the code-entry step after a `requiresTwoFactor` login response,
then remove the block in `AccountPage.onToggle2fa`.

### F.3 Data export is a toast, not a request

`PrivacyPage.exportData()` only shows "Data export requested, we'll email you a
link". Nothing is sent. The backend has `POST /me/data-export`,
`GET /me/data-export` (status) and `GET /me/data-export/download`. Wire the row
to them: request, show the status, offer the download when ready. The Privacy
Policy already promises this.

### F.4 Signed-in devices

The Privacy Policy and Terms say users can "see every signed-in device and
revoke any of them". There is no such screen. The backend lists devices at
`GET /devices`; check the auth routes for the revoke call and add a "Devices"
section to Account & security.

### F.5 Cancel a plan

The Plans page says "Cancel anytime" and `subscriptionsApi.cancel` exists, but
no button calls it. Add a "Cancel plan" action on the current plan's card, with
a confirm and the "runs to the end of the period" note.
