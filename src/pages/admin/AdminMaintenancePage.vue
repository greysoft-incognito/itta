<script setup lang="ts">
import { ref } from 'vue';
import { useRequest } from '@/services/alova';
import { adminApi, type SweepKind } from '@/services/api/admin';
import { useUiStore } from '@/stores/ui';
import { toastUserError } from '@/utils/user-error';
import ConfirmSheet from '@/components/ui/ConfirmSheet.vue';

const ui = useUiStore();

interface SweepDef {
  kind: SweepKind;
  label: string;
  description: string;
  /**
   * Deletes data rather than recomputing it. "Idempotent" covers re-running
   * safely; it does not mean the first run can be undone.
   */
  destructive?: boolean;
  /** Spelled out in the confirmation, so the operator sees the consequence. */
  consequence?: string;
}
const SWEEPS: SweepDef[] = [
  {
    kind: 'gamification',
    label: 'Gamification',
    description: 'Expire boosts, reset daily/weekly quests, recompute tiers.',
  },
  {
    kind: 'orders',
    label: 'Orders',
    description: 'Recompute reliability and flag overdue orders.',
  },
  {
    kind: 'accounts',
    label: 'Accounts',
    description: 'Generate exports, purge due deletions, expire referrals.',
    destructive: true,
    consequence:
      'Accounts past their deletion grace period will be PERMANENTLY purged, and pending referrals expired. Deleted accounts cannot be recovered.',
  },
  {
    kind: 'media',
    label: 'Media',
    description: 'Garbage-collect unattached uploads past the TTL.',
    destructive: true,
    consequence:
      'Uploaded files not attached to any record and past the TTL will be permanently deleted.',
  },
];

const results = ref<Record<string, Record<string, number>>>({});
const running = ref<SweepKind | null>(null);

const { send: sweep } = useRequest((kind: SweepKind) => adminApi.runSweep(kind), {
  immediate: false,
});

const pendingSweep = ref<SweepDef | null>(null);

/** Recomputes go straight through; deletions ask first. */
function start(def: SweepDef): void {
  if (def.destructive) {
    pendingSweep.value = def;
    return;
  }
  void run(def.kind);
}

function confirmSweep(): void {
  const def = pendingSweep.value;
  pendingSweep.value = null;
  if (def) void run(def.kind);
}

async function run(kind: SweepKind): Promise<void> {
  running.value = kind;
  try {
    results.value[kind] = await sweep(kind);
    ui.toast(`${kind} sweep complete`, 'success');
  } catch (error) {
    toastUserError(ui, error, 'Sweep failed');
  } finally {
    running.value = null;
  }
}
</script>

<template>
  <section class="px-8 py-6">
    <h1 class="font-display text-2xl font-bold text-navy-1 mb-1">Maintenance</h1>
    <p class="text-sm text-ink-3 mb-5">
      Trigger scheduled jobs manually. Each is safe to re-run — but the ones
      marked below DELETE data, and running them once cannot be undone.
    </p>

    <div class="grid grid-cols-2 gap-4 max-w-3xl mx-auto">
      <div
        v-for="s in SWEEPS"
        :key="s.kind"
        class="bg-white border border-line rounded-card p-4 flex flex-col"
      >
        <div class="font-semibold text-ink-1 flex items-center gap-2">
          {{ s.label }}
          <span
            v-if="s.destructive"
            class="text-[10px] font-bold px-1.5 py-0.5 rounded text-coral bg-coral-light/60"
          >
            DELETES DATA
          </span>
        </div>
        <div class="text-xs text-ink-3 mt-0.5 flex-1">{{ s.description }}</div>

        <div
          v-if="results[s.kind]"
          class="text-[11px] text-ink-2 font-mono mt-2 bg-warm rounded-md px-2 py-1"
        >
          <span v-for="(value, key) in results[s.kind]" :key="key" class="mr-2"
            >{{ key }}: {{ value }}</span
          >
        </div>

        <button
          :disabled="running === s.kind"
          class="mt-3 self-start bg-navy-1 text-white text-sm font-bold px-4 py-2 rounded-btn disabled:opacity-50"
          @click="start(s)"
        >
          {{ running === s.kind ? 'Running…' : 'Run sweep' }}
        </button>
      </div>
    </div>
  </section>

    <ConfirmSheet
      :model-value="pendingSweep !== null"
      :title="`Run the ${pendingSweep?.label ?? ''} sweep?`"
      :body="pendingSweep?.consequence ?? ''"
      confirm-label="Run sweep"
      variant="danger"
      @update:model-value="pendingSweep = null"
      @confirm="confirmSweep"
      @cancel="pendingSweep = null"
    />
</template>
