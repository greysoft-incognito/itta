# Build Queue, itta Conference Site

Take the NEXT unchecked item each pass, build it properly + polished, then
check it off. Check an item ONLY when it is genuinely done to the premium bar.

## Scaffold
- [x] Scan main itta app; port the `tui` design tokens into the conference
      Tailwind config + `src/styles/index.css` (buttons, cards, chips, fields,
      type scale)
- [x] Scaffold fresh Vite + Vue 3 project at `./conference-site` (router,
      two routes, runnable stub pages, `npm run build` green)
- [x] Firebase wiring stubs: `firebase.config.js` (placeholders),
      `firebase.js` (init guard + `addRegistration` / `fetchRegistrations` /
      auth helpers)
- [x] Shared data module `src/data/event.js` (event details + option sets)
- [x] Placeholder screenshots at `public/screenshots/`
- [x] `SETUP.md`, full human step-by-step (Firebase keys, rules, deploy)

## Landing page (replace scaffold shells in LandingPage.vue)
- [x] Hero: event name, tagline, date/time/venue, prominent Register CTA,
      tasteful indigo background treatment (premium, restrained)
      → HeroSection.vue (indigo gradient + glow + masked grid, meta row)
- [x] "What is itta" section, 2–3 sentences selling the marketplace
      → AboutSection.vue (lede + 3 value-prop cards)
- [x] Screenshot showcase, 1–2 app shots in device/frame mockups, looks
      great with the placeholder images present
      → ShowcaseSection.vue + PhoneFrame.vue (bezel/notch, onerror fallback)
- [x] Registration form section (anchor `#register`) with all fields:
      full name*, email* (validated), phone*, attendee type* (radio),
      business/brand (optional), city*, session batch* (select),
      how-did-you-hear (optional select) → RegistrationForm.vue
- [x] Client-side validation with clean inline error states
      → per-field validate on blur + on submit, focuses first invalid
- [x] On submit → write to Firebase `registrations`, then premium success
      confirmation (not an alert) → success card w/ first-name + reset
- [x] Footer → SiteFooter.vue

## Admin panel (replace scaffold shell in AdminPage.vue)
- [x] `/admin` login screen gated by Firebase Auth (email/password)
      → AdminLogin.vue + AdminPage.vue auth gate (watchAuth)
- [x] Registrations table: name, email, phone, type, business, city, batch,
      source, timestamp → AdminDashboard.vue table
- [x] Search + filter by attendee type and by session batch
- [x] Total count + per-batch counts (all 3 sessions) → stat tiles
- [x] Export CSV button → utils/csv.js, respects active filters
- [x] Sign-out; premium styling consistent with the landing page

## Polish pass
- [ ] Responsive sweep (375px → desktop), spacing grid, shadows/elevation
- [ ] Micro-interactions, focus states, reduced-motion, empty/loading/error
      states
- [ ] Final review against Definition of Done in CLAUDE.md
