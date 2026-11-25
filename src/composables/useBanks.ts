import { computed, ref } from 'vue';
import { useRetriableRequest } from 'alova/client';
import { banksApi } from '@/services/api/banks';
import type { Bank } from '@/services/api/banks';

/**
 * The payout bank list for the bank picker. Retries a failed load with
 * backoff, reports when it gave up, and can be reloaded on demand.
 */
export function useBanks() {
  const failed = ref(false);

  const { data, loading, send, onSuccess, onFail } = useRetriableRequest(() => banksApi.list(), {
    immediate: true,
    retry: 2,
    backoff: { delay: 1000, multiplier: 2 },
  });

  onSuccess(() => {
    failed.value = false;
  });
  onFail(() => {
    failed.value = true;
  });

  const banks = computed<Bank[]>(() => data.value ?? []);

  const placeholder = computed(() => {
    if (banks.value.length) return 'Select your bank';

    return failed.value ? "Couldn't load banks" : 'Loading banks…';
  });

  function bankNameForCode(code: string | null | undefined): string | null {
    if (!code) return null;

    return banks.value.find((b) => b.code === code)?.name ?? null;
  }

  function reload() {
    if (loading.value) return;

    failed.value = false;
    send().catch(() => undefined);
  }

  function ensureLoaded() {
    if (!banks.value.length && failed.value) reload();
  }

  return { banks, failed, placeholder, bankNameForCode, reload, ensureLoaded };
}
