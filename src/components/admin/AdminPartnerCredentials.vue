<script setup lang="ts">
// A partner's client id and secret, shown once after create or rotate. The
// secret cannot be fetched again, so closing asks the operator to have saved it.
import { ref } from 'vue';
import AdminModal from '@/components/admin/AdminModal.vue';
import { useUiStore } from '@/stores/ui';
import { copyToClipboard } from '@/utils/clipboard';
import type { PartnerCredentials } from '@/services/api/partners';

defineProps<{ credentials: PartnerCredentials | null; partnerName?: string }>();
const emit = defineEmits<{ close: [] }>();

const ui = useUiStore();
const saved = ref(false);

async function copy(label: string, value: string): Promise<void> {
  const ok = await copyToClipboard(value);

  ui.toast(
    ok ? `${label} copied` : `Couldn't copy the ${label.toLowerCase()}`,
    ok ? 'success' : 'error',
  );
}

function close(): void {
  saved.value = false;
  emit('close');
}
</script>

<template>
  <AdminModal
    :model-value="credentials !== null"
    title="Partner credentials"
    :sub="partnerName"
    @update:model-value="saved && close()"
  >
    <template v-if="credentials">
      <p class="text-sm text-ink-2 mb-4">
        Send these to the partner over a secure channel. The secret is shown only now. If it's lost,
        rotate it and send the new one.
      </p>

      <div class="grid gap-3 mb-4">
        <div
          v-for="row in [
            { label: 'Client ID', value: credentials.clientId },
            { label: 'Client secret', value: credentials.clientSecret },
          ]"
          :key="row.label"
        >
          <span class="block text-xs font-bold text-ink-2 mb-1">{{ row.label }}</span>
          <div class="flex items-center gap-2">
            <code
              class="flex-1 min-w-0 break-all bg-warm border border-line rounded-btn px-3 py-2 text-xs"
            >
              {{ row.value }}
            </code>
            <button
              type="button"
              class="text-xs font-bold text-navy-1 border border-line rounded-btn px-3 py-2"
              @click="copy(row.label, row.value)"
            >
              Copy
            </button>
          </div>
        </div>
      </div>

      <label class="flex items-center gap-2 text-sm text-ink-2 mb-4">
        <input v-model="saved" type="checkbox" />
        I've saved the secret somewhere safe
      </label>

      <div class="flex justify-end">
        <button
          type="button"
          class="bg-navy-1 text-white text-sm font-bold px-4 py-2 rounded-btn disabled:opacity-50"
          :disabled="!saved"
          @click="close"
        >
          Done
        </button>
      </div>
    </template>
  </AdminModal>
</template>
