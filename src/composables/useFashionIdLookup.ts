// Debounced validate-and-resolve for a Fashion-ID text input. Drives the
// tag-a-style-by-ID inputs (sew request direct flow, sew post composer):
// grammar-check locally, then resolve to a preview chip via the resolver,
// with distinct states the UI can speak to honestly:
//   idle     — empty / still short enough to be mid-typing
//   invalid  — long enough to judge, and it isn't a Fashion ID
//   checking — valid grammar, resolution in flight
//   ok       — resolved to a taggable design/fabric (style is set)
//   notfound — the server doesn't know this id (or it isn't a design/
//              fabric — the only taggable kinds)
//   error    — couldn't reach the resolver; retry() re-checks

import { ref, watch, type Ref } from 'vue';
import { isFashionId, parseFashionId } from '@/utils/fashion-id';
import { fashionIdApi, type ResolvedStyle } from '@/services/api/fashion-id';
import { RequestException } from '@/Exceptions/RequestException';

export type IdLookupState = 'idle' | 'invalid' | 'checking' | 'ok' | 'notfound' | 'error';

// Shortest legal id is ITT-X-12 (8 chars) — don't call input invalid
// before it could possibly be complete.
const JUDGE_LENGTH = 8;

export function useFashionIdLookup(input: Ref<string>, { debounceMs = 400 } = {}) {
  const state = ref<IdLookupState>('idle');
  const style = ref<ResolvedStyle | null>(null);
  let timer: number | undefined;
  let seq = 0;

  async function check(raw: string) {
    const my = ++seq;
    const parsed = parseFashionId(raw);
    if (!parsed) {
      style.value = null;
      state.value = raw.trim().length >= JUDGE_LENGTH ? 'invalid' : 'idle';
      return;
    }
    state.value = 'checking';
    try {
      const s = await fashionIdApi.resolveStyle(parsed.id);
      if (my !== seq) return; // superseded by newer input
      style.value = s;
      state.value = s ? 'ok' : 'notfound';
    } catch (err) {
      if (my !== seq) return;
      style.value = null;
      state.value =
        err instanceof RequestException && err.statusCode === 404 ? 'notfound' : 'error';
    }
  }

  watch(input, (raw) => {
    style.value = null;
    state.value = isFashionId(raw) ? 'checking' : 'idle';
    window.clearTimeout(timer);
    if (!raw.trim()) return;
    timer = window.setTimeout(() => void check(raw), debounceMs);
  });

  /** Re-run the lookup for the current input (error-state retry). */
  function retry() {
    void check(input.value);
  }

  return { state, style, retry };
}
