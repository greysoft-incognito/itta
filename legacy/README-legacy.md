# Legacy Itta scaffold (Quasar)

This folder holds the pre-rebuild Quasar + Vue 3 frontend. It is **not active** and is **not part of the build**. It exists purely as reference while the active app at the repo root is rewritten in pure Vue 3 + Vite + Tailwind.

## What's in here

- `src/` — original pages, components, layouts, stores, services
- `docs/` — original `project-summary.md` and `implementation-plan.md` (note: these were partly stale by the time the rebuild started — see `project_itta_overview.md` notes in agent memory)
- `quasar.config.ts`, `postcss.config.js`, `eslint.config.js`, `tsconfig.json`, `index.html` — Quasar/CLI configs
- `package.legacy.json` — original `package.json`, renamed so it doesn't conflict with the new root package
- `README.md` — original project README

## What's worth referencing

- `src/services/alova.ts` — alova instance, response envelope parser, `ApiError`, `beforeRequest` token injection, 401 handler. **Ported (with edits) to the new app at `src/services/alova.ts`.**
- `src/services/api/authApi.ts` — login/register/me/logout shapes against the existing Laravel backend. **Ported (with role mapping) to the new app at `src/services/api/auth.ts`.**
- `src/types/domain.ts` — old domain vocabulary (`Customer`, `Fashioneer`, `Job`). **Replaced** in the new app by the correct vocabulary (`Sewee`, `Fashioner`, `SewRequest`, `Order`, `Milestone`).

Everything else can be treated as throwaway.
