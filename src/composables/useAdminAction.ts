import type { Method } from 'alova';
import { useRequest } from '@/services/alova';
import { useUiStore } from '@/stores/ui';

/**
 * An on-demand admin mutation, bound through Alova's `useRequest` (never a bare
 * `await adminApi.x()` in a component). Toasts on success/failure and runs an
 * optional `onDone` (e.g. a list `reload`). Returns `run(...)` to trigger it.
 */
export function useAdminAction<Args extends unknown[]> (
  factory: (...args: Args) => Method,
  successMessage: string,
  onDone?: () => void,
) {
  const ui = useUiStore();

  const { send, loading } = useRequest(factory, { immediate: false })
    .onSuccess(() => {
      ui.toast(successMessage, 'success');
      onDone?.();
    })
    .onError((event) => {
      ui.toast(event.error?.message ?? 'Action failed', 'error');
    });

  return {
    run: send,
    loading,
  };
}
