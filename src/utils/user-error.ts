// THE error→user-message layer (Track C). Every catch path that talks to
// the user routes through here. Principles:
//   - Users are not developers: uuids, codes, backend phrasing and stack
//     noise go to console.error; the user reads relatable copy.
//   - Business errors survive: a 4xx whose message reads like a sentence
//     (e.g. "This post has live bids") is meant for the user.
//   - No spam: identical messages within a short window don't stack.
//   - Honesty: failures are still reported as failures, just in words.

import { RequestException } from '@/Exceptions/RequestException';

export const SERVER_ERROR_MSG = 'Server error, please try again later.';
export const NETWORK_ERROR_MSG = "Can't reach Itta, check your connection and try again.";

/** 404/405/5xx: the server couldn't answer, never the user's fault. */
export function isServerGap(err: unknown): boolean {
  return (
    err instanceof RequestException &&
    (err.statusCode === 404 || err.statusCode === 405 || err.statusCode >= 500)
  );
}

/**
 * Would a normal person understand this as a sentence about THEIR
 * action? Filters out uuids, CODE_STYLE tokens, JSON fragments and
 * dev phrasing that backends sometimes put in error bodies.
 */
function readsHuman(msg: string): boolean {
  if (!msg || msg.length > 180) return false;
  if (/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}/i.test(msg)) return false; // uuid
  if (/^[A-Z0-9_-]{6,}$/.test(msg)) return false; // ERROR_CODE_STYLE
  if (/exception|stack trace|sqlstate|undefined|failed to fetch|networkerror/i.test(msg))
    return false;
  if (/[{}[\]\\]/.test(msg)) return false; // JSON-ish fragments
  return true;
}

/**
 * fetch() network failures are TypeErrors with WELL-KNOWN messages
 * (per browser). Any OTHER TypeError is a code bug (an undefined read
 * somewhere), that's ours, not the user's connection, and telling them
 * to "check your connection" would be a lie.
 */
function isNetworkError(err: unknown): boolean {
  return (
    err instanceof TypeError &&
    /failed to fetch|networkerror|load failed|network request failed/i.test(err.message)
  );
}

/** True while the user is on a sign-in / sign-up screen. */
function onAuthScreen(): boolean {
  return typeof window !== 'undefined' && window.location.pathname.startsWith('/auth');
}

/**
 * Map any thrown value to the message the USER should read.
 * `fallback` lets call sites keep their context-specific phrasing
 * ("Could not remove that card.") for errors that carry nothing human.
 */
export function userErrorMessage(err: unknown, fallback = SERVER_ERROR_MSG): string {
  if (err instanceof RequestException) {
    // A 401 means "your session died" everywhere EXCEPT the auth screens,
    // where it means "those credentials were wrong". Same rule
    // handleAuthExpiry() uses to decide it has nothing to redirect.
    if (err.statusCode === 401 && !onAuthScreen()) return 'Please sign in again to continue.';
    if (isServerGap(err)) return SERVER_ERROR_MSG;
    // Remaining 4xx: business errors the user may act on, but only
    // pass the server's words through when they read like a sentence.
    return err.message && readsHuman(err.message) ? err.message : fallback;
  }
  if (isNetworkError(err)) return NETWORK_ERROR_MSG;
  // A non-network TypeError is a plain code bug, generic copy only
  // (the tagged console.error carries the real detail for us).
  if (err instanceof TypeError) return fallback;
  // Locally-thrown Errors are OUR copy (already written for users).
  if (err instanceof Error && err.message && readsHuman(err.message)) return err.message;
  return fallback;
}

// ── Deduped error toasts ─────────────────────────────────────────────────
// A burst of failures (retry storms, multi-source pages) must not stack
// identical red toasts, one per message per window.

interface UiLike {
  toast(message: string, type?: 'info' | 'success' | 'warning' | 'error' | 'coin'): void;
  /** Open the verification prompt (the ui store provides it). */
  requireKyc?(required: 1 | 2, action: string): void;
  /** Open the upgrade prompt (the ui store provides it). */
  requirePlan?(message: string): void;
}

/** True for an API refusal over a plan limit (`403` with `reason: 'plan_limit'`). */
export function isPlanLimit(err: unknown): boolean {
  return (
    err instanceof RequestException && err.statusCode === 403 && err.body?.reason === 'plan_limit'
  );
}

/**
 * The KYC tier an API refusal asks for (`403` with `reason: 'kyc_required'`), and
 * what the person was trying to do ("Verify your identity to bid on sew posts." →
 * "bid on sew posts"), or null for any other error.
 */
export function kycRequirement(err: unknown): { required: 1 | 2; action: string } | null {
  if (!(err instanceof RequestException) || err.statusCode !== 403) return null;
  if (err.body?.reason !== 'kyc_required') return null;

  const required = err.body.requiredTier === 2 ? 2 : 1;
  const action = err.message.replace(/^Verify your \w+ to /i, '').replace(/\.$/, '');

  return { required, action: action || 'continue' };
}

const recentToasts = new Map<string, number>();
const DEDUPE_WINDOW_MS = 4000;

// ── Session expiry ───────────────────────────────────────────────────────
// When the token dies, EVERY in-flight request 401s at once. Toasting any
// of them (let alone all) reads as "the app broke", the correct UX is a
// single, silent redirect to sign-in that returns the user to where they
// were. `redirecting` gates the burst down to one navigation.
let redirecting = false;

export function isAuthExpiry(err: unknown): boolean {
  return err instanceof RequestException && err.statusCode === 401;
}

/**
 * If this error is an expired/invalid session, redirect to sign-in
 * (once, full navigation so all in-memory state resets) and return
 * true. Callers should stop, no toast, no further handling.
 */
export function handleAuthExpiry(err: unknown): boolean {
  if (!isAuthExpiry(err)) return false;
  if (redirecting) return true;
  const path = window.location.pathname;
  // Already on an auth screen, nothing to do (login failures are the
  // auth pages' own business).
  if (path.startsWith('/auth')) return true;
  redirecting = true;
  // Drop the DEAD persisted session before navigating: the router guard
  // treats any present token as "authenticated" and would bounce
  // /auth/login straight back to the dashboard, which 401s again, an
  // infinite ping-pong of full page loads. Other itta.* state (cart,
  // wishlist) survives, expiry is not sign-out; the same person is
  // expected back.
  localStorage.removeItem('itta.auth.v5'); // keep in sync with stores/auth persist key
  const back = encodeURIComponent(path + window.location.search);
  window.location.assign(`/auth/login?redirect=${back}`);
  return true;
}

/**
 * Standard error surface: technical detail to the console (for us),
 * one deduped, human message to the user. Use for USER-INITIATED
 * actions only, background refresh failures should stay silent.
 * `context` tags the console line (e.g. 'vue:render', 'promise').
 */
export function toastUserError(
  ui: UiLike,
  err: unknown,
  fallback?: string,
  context?: string,
): void {
  console.error(context ? `[itta:${context}]` : '[itta]', err);
  // An expired session is not an error the user should read about, it's
  // a redirect to sign-in (exactly once, however many requests 401).
  if (handleAuthExpiry(err)) return;
  // A missing KYC tier gets the verification prompt, not just a message.
  const kyc = kycRequirement(err);
  if (kyc && ui.requireKyc) {
    ui.requireKyc(kyc.required, kyc.action);
    return;
  }
  // A plan limit gets the upgrade prompt.
  if (isPlanLimit(err) && ui.requirePlan) {
    ui.requirePlan((err as RequestException).message);
    return;
  }
  const msg = userErrorMessage(err, fallback);
  const now = Date.now();
  if (now - (recentToasts.get(msg) ?? 0) < DEDUPE_WINDOW_MS) return;
  recentToasts.set(msg, now);
  ui.toast(msg, 'error');
}
