# Behavioural checks

`pnpm check`

Four checks over the logic that a green build cannot vouch for. **No test
framework is installed** — each check is a plain TypeScript file that imports
real app code, runs it against fixtures, prints what it produced, and asserts.
`esbuild` (already a Vite dependency) bundles it; `node` runs it.

| Check | Covers |
|---|---|
| `sew-timeline` | `sewJobPhases` — step states, failed runs, materials leg |
| `rental-timeline` | `rentalPhases` — condition photos as deposit evidence |
| `delivery-seam` | a pickup request must be visible to the counterparty |
| `delivery-pricing` | `quoteDelivery` — the money formula and its invariants |

## Contract

Every check prints exactly one verdict line:

```
CHECK: PASS
CHECK: FAIL
```

A check that prints **neither** is treated as a failure — a silent crash must
not read as success. (The first version of the runner substring-matched
`FAILED`, and a scenario *label* — "3. Garment run FAILED" — reported a
failure for a check that had passed. Prose is not a protocol.)

Each check also prints the timeline or rate table it produced, so a failure
shows you the actual output rather than only which assertion tripped.

## Why these exist

Every bug below **passed `pnpm build` and passed eslint**. Type-checking
cannot tell you that a timeline step is lying, that a currency is off by 100×,
or that one role's action never reaches another role's screen.

1. **Currency unit error** — the delivery rate card was written in kobo while
   the app stores whole naira. Every fee would have rendered 100× too high.
2. **Failed runs erased completed steps** — `failed` isn't on the status
   track, so `stepIndex` returned `-1` and every step compared `>= -1`. A
   rider who collected an item then couldn't deliver showed "Collected" as
   blocked, erasing something that demonstrably happened.
3. **Duplicate Vue `:key`** — the fabric leg's `transit` step collided with
   the Materials phase's own `fabric-transit`, giving two steps the same key
   in one list.
4. **Wrong-perspective copy** — the fabric leg told the client "On the way to
   you" when the item was going to the tailor.
5. **A pickup request was invisible** — `draft` and `unassigned` rendered
   identically, so a tailor could request a pickup and the client saw no
   change at all. Found by writing the check *before* assuming.
6. **A too-strict assertion of our own** — the sew check demanded every done
   step carry its own timestamp, but a step can be legitimately done because
   a *later* event proves it.

Items 2–5 were in code written days earlier by the same person who believed
it worked. Re-reading shows you what you intended; running shows you what it
does.

## Adding a check

Drop a `*.check.ts` file in this directory. It is picked up automatically.
Import from `../src/...` or the `@/` alias — both resolve. End with the
verdict line.

Keep them **behavioural**: money, timelines, state machines, cross-role
seams. Things where being wrong is invisible until a user is affected.

## Proposal: promote these to a real test runner

These checks earn their keep, but they are deliberately minimal and have real
limits — no watch mode, no per-assertion reporting, no coverage, no component
mounting, and the whole file stops at the first thrown error.

**Recommendation: `vitest`.** It shares Vite's config and transform pipeline,
so the `@/` alias, TypeScript and `.vue` handling all work with no extra
setup, and it is the standard pairing for this stack.

```
pnpm add -D vitest @vue/test-utils happy-dom
```

Migration is mechanical — the fixtures and assertions carry over almost
unchanged; only the harness scaffolding is replaced:

```ts
// checks/sew-timeline.check.ts     ->  src/utils/order-phases.spec.ts
check(cond, 'msg')                  ->  expect(actual).toEqual(expected)
console.log(ok ? 'CHECK: PASS' …)   ->  (deleted — the runner reports)
```

**This has not been done, because adding a dependency is the maintainer's
call, not an autonomous one.** The first three suites worth writing, in
order of how much they'd have caught:

1. `utils/delivery-pricing` — the money formula and its invariants
2. `utils/order-phases` — timeline state machines for all three order kinds
3. `utils/user-error` — the error→copy mapping, especially `readsHuman()`
   and the 401-on-auth-screen rule

Until then, `pnpm check` runs in seconds and gates the same logic.
