# Design-consistency audit coverage

Tracks which regions of the conference-site codebase have been swept for
design-system drift (token use, type scale, spacing, component idioms vs. the
ported itta `tui` language). Newest pass at top.

| Pass | Region swept | Verdict |
| ---- | ------------ | ------- |
| 1 | `src/components/*` (Hero, About, Showcase, PhoneFrame, RegistrationForm, Footer, AppHeader) + `src/pages/LandingPage.vue` | Mostly clean. 2 findings logged (stock-indigo tint drift; footer raw `text-xs`), both FIXED in pass 3. Fixed inline: dead zero-opacity path in About spark icon. |
| 3 | `src/components/admin/*` (AdminLogin, AdminDashboard) + `src/pages/AdminPage.vue` | No stock-palette or raw-hex drift, token discipline held. 1 finding logged (ad-hoc font sizes), FIXED pass 4. |
| 4 | `src/styles/index.css` + `tailwind.config.js` (token source of truth) | Usage audit of every primitive. 3 findings (unused `shadow-glow`; ad-hoc `text-[13px]`; unused vocabulary), all FIXED pass 5. |
| 5 | `index.html` + `src/main.js` + `App.vue` + `router/index.js` (site chrome / doc head) | main/App/router clean. 2 findings on `index.html` (theme-color, OG/Twitter meta), FIXED pass 6. |
| 6 | Interaction / focus-state consistency (dimension) across buttons, links-as-buttons, custom radios, inputs | Inputs OK. 2 findings (`.btn` focus ring, radio focus), FIXED pass 7. |
| 7 | Responsive layout / spacing consistency across sections + admin (375px→desktop) | 2 findings (duplicated section rhythm; off-grid `gap-2.5`/`p-2.5`), FIXED pass 8. |
| 8 | `SETUP.md` accuracy vs. current build (ports, collection, config template) | 1 finding (`storageBucket` guidance), FIXED pass 9. |
| 9 | `src/utils/*` (csv, format) + Definition-of-Done review + functional preview | CSV BOM verified real U+FEFF; utils clean. Preview serves `/`, `/admin` (SPA 200), `/og-image.png`. All DoD criteria met. No new findings. |

## Coverage complete
Every region with a design surface has been swept over passes 1–9: all landing
+ admin components, pages, `styles/index.css` + `tailwind.config.js`, site
chrome (`index.html` + main/App/router), focus-state dimension, responsive
layout/spacing dimension, `SETUP.md` docs, and `src/utils/*`. The only unswept
files, `src/firebase.js` / `firebase.config.js` code, have no visual/design
surface. No open design-consistency findings remain.
