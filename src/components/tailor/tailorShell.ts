import { ref } from 'vue';

// Shared tailor-shell navigation state. TailorLayout is the writer; the
// root-tab pages and TailorPushedBack read it.
//
// A bottom-nav root page normally renders as a "parent": no back button,
// bottom nav visible. But when an in-page control on some other page
// navigates to a root path (e.g. home's quick actions → /tailor/listings),
// that visit renders "pushed": a back button returns to the initiating page
// and the bottom nav is hidden. The mode is stamped per history entry
// (history.state.tuiPushed) so refresh and back/forward traversal restore
// the mode each entry was created with.

/** True when the currently shown root-tab page was pushed from another page. */
export const parentPushed = ref(false);

// One-shot flag: set by TailorBottomNav on a tab tap, consumed by the
// layout's route watcher to classify the navigation that follows it.
let viaTab = false;
export function markTabNav(): void {
  viaTab = true;
}
export function consumeTabNav(): boolean {
  const v = viaTab;
  viaTab = false;
  return v;
}

// Arriving from these paths never counts as "pushed" — they're entry/exit
// flows (login redirects, landing), not pages a user expects to pop back to.
const NEVER_BACK_TO = ['/auth', '/logout', '/onboarding'];

/** Is `back` (history.state.back) a page a back button may return to? */
export function isPushableBack(back: unknown): boolean {
  if (typeof back !== 'string' || !back || back === '/') return false;
  return !NEVER_BACK_TO.some((p) => back === p || back.startsWith(`${p}/`));
}
