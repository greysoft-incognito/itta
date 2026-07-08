# Change Log, itta Conference Site

Per-pass record of what was built + exact files touched. An empty entry means
the pass produced nothing and should be redone.

## Pass 1, Understand itta + scaffold the separate project

**Built:** Scanned the main itta app's design language (the tailor-side
"Atelier Console" `tui` system: indigo `#4F46E5` accent, slate/panel/line/ink
tokens, exact type scale + component idioms in `src/styles/tailor.css`). Ported
those tokens into a fresh, self-contained Vite + Vue 3 project at
`./conference-site`, wired Firebase (placeholders only), and stood up runnable
on-brand stub pages. `npm run build` is green (30 modules, no errors).

**Files created:**
- `conference-site/package.json`, vue, vue-router, firebase; vite/tailwind
- `conference-site/vite.config.js`, `@` alias, port 5174
- `conference-site/index.html`
- `conference-site/postcss.config.js`
- `conference-site/tailwind.config.js`, itta tokens ported (accent/surface/
  line/ink/body/mute/ok/warn/err), radii, shadows, animations
- `conference-site/src/styles/index.css`, type scale + `.btn`/`.card`/`.chip`/
  `.field` primitives ported from `tui`
- `conference-site/src/firebase.config.js`, PLACEHOLDER config + configured-flag
- `conference-site/src/firebase.js`, init guard + `addRegistration`,
  `fetchRegistrations`, `adminSignIn`, `adminSignOut`, `watchAuth`
- `conference-site/src/data/event.js`, event details + attendee/session/source
  option sets + `labelFor`
- `conference-site/src/main.js`, `src/App.vue`, `src/router/index.js`
- `conference-site/src/pages/LandingPage.vue`, scaffold hero + section anchors
- `conference-site/src/pages/AdminPage.vue`, scaffold shell
- `conference-site/public/favicon.svg`
- `conference-site/public/screenshots/screenshot-1.png`, `screenshot-2.png`,
  `README.md`, placeholders
- `conference-site/.gitignore`, `jsconfig.json`
- `conference-site/SETUP.md`, full human setup/deploy guide
- `conference-site/.claude/QUEUE.md`, `TODO.md`, `audit_report.json`

**Next:** Landing hero (first unchecked QUEUE item).

## Pass 2 (loop), Build the full landing page + first design sweep

**Built the complete landing page**, replacing the scaffold shells:
- `src/components/AppHeader.vue`, sticky bar, transparent→white on scroll
- `src/components/HeroSection.vue`, indigo gradient + radial glow + masked
  grid, event meta row, dual CTA
- `src/components/AboutSection.vue`, "What is itta" lede + 3 value-prop cards
- `src/components/ShowcaseSection.vue` + `PhoneFrame.vue`, two phone mockups
  (bezel/notch) with onerror fallback so placeholders never look broken
- `src/components/RegistrationForm.vue`, all 8 fields, per-field validation
  (blur + submit, focuses first invalid), Firebase submit via
  `addRegistration`, premium success confirmation card (not an alert), plus
  graceful "not configured yet" + error states
- `src/components/SiteFooter.vue`
- `src/pages/LandingPage.vue`, composes the sections
- Fixed inline: removed dead zero-opacity `<path>` in About spark icon
- `npm run build` green (55 modules)

**Design sweep (see COVERAGE.md):** swept all landing components + LandingPage.
Findings appended below.

## Design-consistency findings

- [x] `src/components/HeroSection.vue` & `src/components/PhoneFrame.vue`: used
      Tailwind's STOCK indigo palette + raw hex outside itta's token system.
      **Fixed pass 3:** added an itta-owned `accent` tint ramp (50/100/300/900/
      950) to `tailwind.config.js` + `--accent-900/950` CSS vars; swapped all
      `indigo-*` utilities → `accent-*` and gradient hex → `var(--accent-*)`.
- [x] `src/components/SiteFooter.vue`: copyright used raw `text-xs text-mute`.
      **Fixed pass 3:** replaced with `.t-cap`.

## Pass 3 (loop), Admin panel + token fixes + sweep

**Completed the two open findings** (above) and **built the admin panel:**
- `src/utils/csv.js`, RFC-4180 CSV builder + download (BOM for Excel)
- `src/utils/format.js`, Firestore Timestamp → local + ISO
- `src/components/admin/AdminLogin.vue`, Firebase email/password, friendly
  error mapping
- `src/components/admin/AdminDashboard.vue`, total + per-batch stat tiles,
  search + type/batch filters, table, CSV export (respects filters), sign-out,
  loading/empty/filtered-empty/error states
- `src/pages/AdminPage.vue`, auth gate (not-configured / resolving / login /
  dashboard) via `watchAuth`
- `npm run build` green (61 modules; firebase code-split into its own chunk)

**Design sweep (COVERAGE.md):** swept `src/components/admin/*` + AdminPage.
No stock-palette or raw-hex drift (token discipline held). New finding below.

- [x] Ad-hoc font sizes bypassed the itta type scale (`text-3xl` stat numbers;
      arbitrary `sm:text-[32px]` section headings). **Fixed pass 4:** added
      `.t-metric` (30/36/800 tabular) and `.t-display-lg` (fluid clamp
      24→32px) to `src/styles/index.css`; replaced usages in AdminDashboard,
      AboutSection, ShowcaseSection, RegistrationForm.

## Pass 4 (loop), Type-scale tokens + token-file sweep

**Completed** the type-scale finding (above). Build green (61 modules).

**Design sweep (COVERAGE.md):** swept the token source of truth, `src/styles/index.css` + `tailwind.config.js`, auditing every defined
primitive for usage. Findings below.

- [x] `shadow-glow` defined but unused. **Fixed pass 5:** applied to the form's
      primary "Complete registration" button in `RegistrationForm.vue` (accent
      button on white); `.btn:disabled` already clears the shadow.
- [x] Ad-hoc `text-[13px]` in AdminLogin + RegistrationForm. **Fixed pass 5:**
      snapped all three to `text-sm` (14px = Body step). (`.field-label`'s own
      13px is a deliberate form-label primitive, left as-is.)
- [x] Unused ported vocabulary. **Fixed pass 5:** pruned `.panel-card`,
      `.chip-ok`, `.chip-neutral` from `index.css`. (`.btn-danger` was never
      ported into this project, no destructive actions here, so nothing to
      remove there.)

## Pass 5 (loop), Resolve token findings + site-chrome sweep

**Completed** all three pass-4 findings (above). Build green.

**Design sweep (COVERAGE.md):** swept the site chrome / document head
(`index.html`) plus `src/main.js`, `App.vue`, `router/index.js`. Findings below.

- [x] `index.html` missing `theme-color`. **Fixed pass 6:** added
      `<meta name="theme-color" content="#3730A3">`.
- [x] `index.html` missing Open Graph / Twitter Card meta. **Fixed pass 6:**
      added full og:* + twitter:* tags, generated an on-brand indigo-gradient
      `public/og-image.png` (1200×630) placeholder, and documented the domain +
      image swap in SETUP.md §7.

## Pass 6 (loop), Social meta + focus-state sweep

**Completed** both pass-5 findings (above). `public/og-image.png` ships to
`dist/`; build green (61 modules).

**Design sweep (COVERAGE.md):** swept a new DIMENSION, interaction /
focus-state consistency across all interactive elements (buttons, links-as-
buttons, custom radios, inputs). Findings below.

- [x] `.btn` family had no `:focus-visible` style. **Fixed pass 7:** added a
      unified `.btn:focus-visible` accent ring (3px rgba(79,70,229,0.35))
      matching `.field:focus-within`.
- [x] `sr-only` attendee-type radios had no visible focus indicator. **Fixed
      pass 7:** added `has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent/40`
      to the label so keyboard focus shows on the custom control.

## Pass 7 (loop), Focus rings + responsive/spacing sweep

**Completed** both pass-6 focus findings (above). Build green; both rules
verified in the compiled CSS.

**Design sweep (COVERAGE.md):** swept responsive layout / spacing consistency
across all sections + admin. Container widths and `px-5 py-20 sm:py-28` rhythm
are consistent; two findings below.

- [x] Section rhythm hand-duplicated. **Fixed pass 8:** added `.section`
      (px-5 py-20 sm:py-28) + `.section-lede` primitives to `index.css`; applied
      across About/Showcase/RegistrationForm, removing the repeated utilities.
      (Widths stay per-section.) Verified no residual `py-20 sm:py-28` in
      components + `.section` compiled to `padding:80px 20px`.
- [x] Off-grid spacing. **Fixed pass 8:** `gap-2.5` → `gap-2` (8px) in the radio
      grid; PhoneFrame bezel + notch → `p-3`/`top-3` (12px). No off-grid values
      remain.

## Pass 8 (loop), Layout primitive + grid snap + docs sweep

**Completed** both pass-7 findings (above). Build green (61 modules).

**Design sweep (COVERAGE.md):** swept `SETUP.md` for accuracy vs. the current
build (ports, collection name, config template). Ports (5174) + collection
(`registrations`) match. One finding below.

- [x] Misleading `storageBucket` guidance in SETUP.md §1. **Fixed pass 9
      (final):** rewrote the §1 note, `storageBucket` is unused by this app
      (Firestore + Auth only); if kept, paste the console value verbatim
      (`.firebasestorage.app` for 2024+ projects, not the placeholder
      `.appspot.com`).

## Pass 9 (loop, final), Docs fix + Definition-of-Done review

**Completed** the pass-8 SETUP.md finding (above).

**Final sweep, Definition of Done (CLAUDE.md) + functional verification.**
Swept `src/utils/*` (last unaudited region): CSV BOM verified as real U+FEFF
(bytes `ef bb bf`); no design/consistency issues. Ran the built site under
`npm run preview` and confirmed it serves:
- `/` → correct `<title>`, `theme-color`, and OG meta present
- `/admin` → 200 via SPA history fallback
- `/og-image.png` → 200 `image/png`

**Definition-of-Done checklist (all met):**
- [x] Premium, on-brand landing (Hero indigo treatment, About, Showcase, Footer)
- [x] Clean validated registration form, all 8 fields + inline errors
- [x] Saves to Firebase `registrations` (`addRegistration`)
- [x] Polished success confirmation (not an alert)
- [x] `/admin` gated by Firebase Auth (login screen)
- [x] Registrations table with type/batch filters, total + per-session counts,
      CSV export
- [x] All Firebase code written; only credentials + rules left to human,
      documented in SETUP.md
- [x] Design system ported from itta `tui` tokens; consistent type scale,
      spacing grid, focus states, social meta

**Coverage complete:** every region with a design surface has been swept
(components, pages, styles/config, site chrome, focus states, layout/spacing,
docs, utils). Remaining unswept files (`firebase.js`/`firebase.config.js` code)
have no visual/design surface. **No new design-consistency findings**, the
build meets the CLAUDE.md Definition of Done. Loop can wind down.
