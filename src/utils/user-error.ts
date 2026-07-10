// THE error→user-message layer (Track C). Every catch path that talks to
// the user routes through here. Principles:
//   - Users are not developers: uuids, codes, backend phrasing and stack
//     noise go to console.error; the user reads relatable copy.
//   - Business errors survive: a 4xx whose message reads like a sentence
//     (e.g. "This post has live bids") is meant for the user.
//   - No spam: identical messages within a short window don't stack.
//   - Honesty: failures are still reported as failures — just in words.

import { RequestException } from '@/Exceptions/RequestException';

export const SERVER_ERROR_MSG = 'Server error — please try again later.';
export const NETWORK_ERROR_MSG = "Can't reach Itta — check your connection and try again.";

/** 404/405/5xx: the server couldn't answer — never the user's fault. */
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
 * somewhere) — that's ours, not the user's connection, and telling them
 * to "check your connection" would be a lie.
 */
function isNetworkError(err: unknown): boolean {
  return (
    err instanceof TypeError &&
    /failed to fetch|networkerror|load failed|network request failed/i.test(err.message)
  );
}

/**
 * Map any thrown value to the message the USER should read.
 * `fallback` lets call sites keep their context-specific phrasing
 * ("Could not remove that card.") for errors that carry nothing human.
 */
export function userErrorMessage(err: unknown, fallback = SERVER_ERROR_MSG): string {
  if (err instanceof RequestException) {
    if (err.statusCode === 401) return 'Please sign in again to continue.';
    if (isServerGap(err)) return SERVER_ERROR_MSG;
    // Remaining 4xx: business errors the user may act on — but only
    // pass the server's words through when they read like a sentence.
    return err.message && readsHuman(err.message) ? err.message : fallback;
  }
  if (isNetworkError(err)) return NETWORK_ERROR_MSG;
  // A non-network TypeError is a plain code bug — generic copy only
  // (the tagged console.error carries the real detail for us).
  if (err instanceof TypeError) return fallback;
  // Locally-thrown Errors are OUR copy (already written for users).
  if (err instanceof Error && err.message && readsHuman(err.message)) return err.message;
  return fallback;
}

// ── Deduped error toasts ─────────────────────────────────────────────────
// A burst of failures (retry storms, multi-source pages) must not stack
// identical red toasts — one per message per window.

interface UiLike {
  toast(message: string, type?: 'info' | 'success' | 'warning' | 'error' | 'coin'): void;
}

const recentToasts = new Map<string, number>();
const DEDUPE_WINDOW_MS = 4000;

/**
 * Standard error surface: technical detail to the console (for us),
 * one deduped, human message to the user. Use for USER-INITIATED
 * actions only — background refresh failures should stay silent.
 * `context` tags the console line (e.g. 'vue:render', 'promise').
 */
export function toastUserError(
  ui: UiLike,
  err: unknown,
  fallback?: string,
  context?: string,
): void {
  console.error(context ? `[itta:${context}]` : '[itta]', err);
  const msg = userErrorMessage(err, fallback);
  const now = Date.now();
  if (now - (recentToasts.get(msg) ?? 0) < DEDUPE_WINDOW_MS) return;
  recentToasts.set(msg, now);
  ui.toast(msg, 'error');
}
