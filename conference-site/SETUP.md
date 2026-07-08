# itta Tailor Conference, Setup & Deploy

Everything in this project is built and runnable. Only the items in
**§1 (Firebase credentials)** and **§4 (security rules)** require a human,
because they involve secrets/console clicks that cannot be scripted safely.

This site is **self-contained**: it has its own `package.json` and
`node_modules` and does not touch the main itta app.

---

## 0. Run it locally (no Firebase needed to see the site)

```bash
cd conference-site
npm install
npm run dev        # → http://localhost:5174
```

The site renders fine before Firebase is configured. Submitting the form or
opening `/admin` will show a friendly "not configured yet" state until you
finish §1.

---

## 1. Create the Firebase project & get your config  ⟵ HUMAN

1. Go to <https://console.firebase.google.com/> and click **Add project**.
   Name it e.g. `itta-conference`. Google Analytics is optional, you can
   turn it off.
2. In the project, click the **Web** icon ( `</>` ) to "Add an app to get
   started". Give it a nickname (e.g. `conference-web`). **Do not** check
   "Firebase Hosting" yet (optional, see §6). Click **Register app**.
3. Firebase shows you a `firebaseConfig` object. Copy those values.
4. Open **`src/firebase.config.js`** in this project and replace every
   `PASTE_..._HERE` placeholder with the matching real value:

   | Placeholder in file            | Firebase field        |
   | ------------------------------ | --------------------- |
   | `PASTE_API_KEY_HERE`           | `apiKey`              |
   | `PASTE_PROJECT_ID_HERE`        | `projectId` (used in 3 spots) |
   | `PASTE_MESSAGING_SENDER_ID_HERE` | `messagingSenderId` |
   | `PASTE_APP_ID_HERE`            | `appId`               |

   > `authDomain` derives from `projectId` (`<projectId>.firebaseapp.com`), > just get the project id right. **`storageBucket` is not used by this app**
   > (it only touches Firestore + Auth, never Storage), so its value doesn't
   > matter. If you'd rather keep it accurate anyway, paste the exact
   > `storageBucket` string from your console, newer projects (2024+) use a
   > `.firebasestorage.app` bucket, older ones use `.appspot.com`, so don't
   > assume the placeholder's `.appspot.com` form is correct.

Once real values are in place, the app auto-detects it (`isFirebaseConfigured`
flips to `true`) and the form + admin start talking to Firebase.

---

## 2. Enable Firestore  ⟵ HUMAN

1. In the Firebase console left nav: **Build → Firestore Database**.
2. Click **Create database**.
3. Choose a location close to your attendees (e.g. `eur3` or a Nigeria-near
   region). This cannot be changed later.
4. Start in **production mode** (we apply real rules in §4). Click **Create**.

The app writes to a collection called **`registrations`** (created
automatically on the first sign-up, no manual collection creation needed).

---

## 3. Enable Authentication (admin login)  ⟵ HUMAN

1. Left nav: **Build → Authentication → Get started**.
2. Under **Sign-in method**, enable **Email/Password**. Save.
3. Go to the **Users** tab → **Add user**. Create your admin account, e.g.
   - Email: `admin@yourdomain.com`
   - Password: (a strong password you'll remember)

   This is the ONLY account that will be able to open `/admin` and read
   registrations. Create as many admin users here as you need, anyone in
   this list can log in.

---

## 4. Apply Firestore security rules  ⟵ HUMAN (copy/paste)

The rules below let **anyone** create a registration (the public form) but let
**only signed-in admins** read them. Without these rules your data is either
locked out or wide open, apply them.

Firebase console → **Firestore Database → Rules** tab → replace everything
with this, then **Publish**:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    // Public conference registrations.
    match /registrations/{doc} {
      // Anyone can submit the form.
      allow create: if
        request.resource.data.fullName is string &&
        request.resource.data.email is string &&
        request.resource.data.fullName.size() > 0 &&
        request.resource.data.email.size() > 0;

      // Only a signed-in (admin) user can read the list.
      allow read: if request.auth != null;

      // Nobody edits or deletes through the app.
      allow update, delete: if false;
    }

    // One-per-email / one-per-phone guard (rejects duplicate sign-ups).
    // A doc reserves each email/phone. `get` is allowed so the form can check
    // "is this taken?"; `list` is denied so nobody can dump all emails/phones.
    // `create` is allowed once; re-writing an existing key is an update, which
    // is denied — so a second registration with the same email/phone fails.
    match /reg_keys/{key} {
      allow get, create: if true;
      allow list, update, delete: if false;
    }
  }
}
```

> Because reads require `request.auth != null` and the only accounts that
> exist are the admin users you created in §3, the registrations list is
> effectively admin-only.

> **Duplicate sign-ups** are rejected: an attendee can't register the same
> email or phone twice. This needs the `reg_keys` rule above — until you apply
> it, sign-ups still work but the duplicate check is skipped. Existing
> registrations aren't affected (they're only de-duplicated going forward, once
> someone re-submits and the key gets reserved).

> **Session slots:** attendees choose their own session window
> (10–12, 12–2, 2–4) on the form. You can see the per-session totals and filter
> by session in the admin panel.

---

## 5. Verify end to end

1. `npm run dev`, open the site, and submit a test registration. You should
   see the premium success confirmation.
2. In the Firebase console → Firestore, confirm a new doc appeared under
   `registrations`.
3. Open `http://localhost:5174/admin`, log in with your §3 admin account, and
   confirm the test row shows in the table with correct counts + CSV export.

---

## 6. Deploy (optional, pick one)

The build output is a static SPA in `dist/`. Any static host works. Because
it uses HTML5 history routing, configure the host to rewrite all paths to
`index.html` (so `/admin` deep-links work).

**Build:**

```bash
npm run build      # → dist/
```

### Option A, Firebase Hosting

```bash
npm install -g firebase-tools
firebase login
firebase init hosting     # public dir: dist  •  single-page app: Yes  •  don't overwrite index.html
firebase deploy
```

### Option B, Netlify  (config already included)

A ready-to-use `netlify.toml` ships in this folder (build command, publish
dir, Node version, SPA redirect, asset caching), plus a `public/_redirects`
fallback. Two ways to deploy:

**From the Netlify UI (connect the Git repo):**

1. New site → Import from Git → pick this repo.
2. Set **Base directory** to `conference-site` (this repo also contains the
   main app, so Netlify must build from here). Build command and publish dir
   are read from `netlify.toml` automatically.
3. Deploy. `/admin` deep-links work via the SPA redirect.

**From the Netlify CLI (deploy just this folder):**

```bash
npm install -g netlify-cli
cd conference-site
npm run build
netlify deploy --prod      # first run links/creates the site; publish dir is read from netlify.toml
```

**Drag-and-drop:** run `npm run build`, then drag the `conference-site/dist`
folder onto app.netlify.com. The bundled `_redirects` keeps `/admin` working.

### Option C, Vercel

### Option C, Vercel

- Framework preset: **Vite**. Vercel handles SPA rewrites automatically.

---

## 7. Social share card (optional polish)

The site ships with Open Graph / Twitter meta so the link previews nicely when
shared (social, WhatsApp, QR at the event). Two things to personalise in
`index.html`:

1. **Domain**, replace `https://example.com/` in the `og:url` tag with your
   real deployed URL.
2. **Share image**, `public/og-image.png` is an on-brand indigo placeholder
   (1200×630). Drop in a real 1200×630 PNG (event name, date, logo) at the same
   path to control exactly how the link looks when shared.

---

## Checklist for the human

- [ ] §1 Paste real Firebase config into `src/firebase.config.js`
- [ ] §2 Firestore database created (production mode)
- [ ] §3 Email/Password auth enabled + admin user created
- [ ] §4 Security rules pasted & published
- [ ] §5 Verified a test registration round-trips to `/admin`
- [ ] §6 Deployed (if going live)
- [ ] §7 (Optional) Set real `og:url` domain + replace `public/og-image.png`
