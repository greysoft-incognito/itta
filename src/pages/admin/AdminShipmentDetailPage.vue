<script setup lang="ts">
// One run, for ops (§8.z).
//
// This is the screen a moderator opens when resolving a damage claim or a
// "it never arrived" dispute. It shows the two things that settle those
// arguments: the full event trail (who did what, when) and BOTH proofs —
// condition at pickup versus condition at delivery.
import { computed, ref } from 'vue';
import { useRoute } from 'vue-router';
import { shipmentsApi } from '@/services/api/shipments';
import { useUiStore } from '@/stores/ui';
import { isServerGap, toastUserError } from '@/utils/user-error';
import { formatNaira } from '@/utils/format';
import { LEG_COPY, STATUS_COPY, statusTone } from '@/utils/shipments';
import type { ProofOfDelivery, Shipment, ShipmentParty } from '@/types/domain';

const route = useRoute();
const ui = useUiStore();

const run = ref<Shipment | null>(null);
const loading = ref(true);
const backendMissing = ref(false);

async function load(): Promise<void> {
  try {
    run.value = await shipmentsApi.detail(route.params.id as string);
    backendMissing.value = false;
  } catch (err) {
    if (isServerGap(err)) {
      backendMissing.value = true;
      return;
    }
    toastUserError(ui, err, "Couldn't load that run.", 'admin:shipment');
  } finally {
    loading.value = false;
  }
}
void load();

const toneClass: Record<string, string> = {
  ok: 'text-cui-ok bg-cui-ok/10',
  warn: 'text-cui-warn bg-cui-warn/10',
  err: 'text-cui-err bg-cui-err/10',
  mute: 'text-ink-3 bg-warm',
};

function partyLine(p: ShipmentParty): string {
  const a = p.address;
  if (!a) return p.name;
  return `${p.name} — ${a.line1}, ${a.city}, ${a.state}`;
}

function when(iso?: string | null): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('en-NG', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

const proofs = computed<{ label: string; hint: string; proof: ProofOfDelivery | null }[]>(() => {
  const r = run.value;
  if (!r) return [];
  return [
    {
      label: 'At pickup',
      hint: `Condition when collected from ${r.pickup.name}`,
      proof: r.proofPickup ?? null,
    },
    {
      label: 'At delivery',
      hint: `Condition when handed to ${r.dropoff.name}`,
      proof: r.proofDropoff ?? null,
    },
  ];
});
</script>

<template>
  <section class="px-8 py-6">
    <div
      v-if="backendMissing"
      class="bg-white border border-line rounded-card px-5 py-6 text-sm text-ink-2"
    >
      <div class="font-bold text-navy-1 mb-1">Deliveries aren't live yet</div>
      The rider endpoints (§8.z) haven't shipped.
    </div>

    <p v-else-if="loading" class="text-sm text-ink-3">Loading…</p>
    <p v-else-if="!run" class="text-sm text-ink-3">Run not found.</p>

    <template v-else>
      <div class="flex items-start justify-between mb-4">
        <div>
          <h1 class="font-display text-2xl font-bold text-navy-1">{{ run.fashionId }}</h1>
          <p class="text-sm text-ink-3">{{ LEG_COPY[run.leg].label }} · {{ run.itemSummary }}</p>
        </div>
        <span
          :class="['text-xs font-bold px-2.5 py-1 rounded-btn', toneClass[statusTone(run.status)]]"
        >
          {{ STATUS_COPY[run.status] }}
        </span>
      </div>

      <div
        v-if="run.failureReason"
        class="bg-white border border-cui-err/30 rounded-card px-4 py-3 mb-5 text-sm"
      >
        <div class="font-bold text-cui-err mb-0.5">Reported failure</div>
        {{ run.failureReason }}
      </div>

      <div class="grid grid-cols-2 gap-4 mb-6">
        <div class="bg-white border border-line rounded-card p-4 text-sm">
          <div class="text-[11px] uppercase tracking-wider text-ink-3 mb-1">Route</div>
          <div class="mb-1"><strong>From:</strong> {{ partyLine(run.pickup) }}</div>
          <div><strong>To:</strong> {{ partyLine(run.dropoff) }}</div>
        </div>
        <div class="bg-white border border-line rounded-card p-4 text-sm">
          <div class="text-[11px] uppercase tracking-wider text-ink-3 mb-1">Assignment</div>
          <div class="mb-1"><strong>Rider:</strong> {{ run.rider?.name ?? 'Unassigned' }}</div>
          <div>
            <strong>Fee:</strong> {{ formatNaira(run.riderFee) }}
            <span v-if="run.distanceKm != null" class="text-ink-3">· {{ run.distanceKm }} km</span>
          </div>
        </div>
      </div>

      <!-- Proof: the before/after that settles a damage claim. -->
      <h2 class="font-bold text-navy-1 mb-2">Proof of condition</h2>
      <div class="grid grid-cols-2 gap-4 mb-6">
        <div
          v-for="p in proofs"
          :key="p.label"
          class="bg-white border border-line rounded-card p-4"
        >
          <div class="text-[11px] uppercase tracking-wider text-ink-3">{{ p.label }}</div>
          <div class="text-xs text-ink-3 mb-2">{{ p.hint }}</div>
          <template v-if="p.proof">
            <div class="text-xs text-ink-2 mb-2">
              {{ when(p.proof.capturedAt) }}
              <span v-if="p.proof.recipientName">· received by {{ p.proof.recipientName }}</span>
            </div>
            <div v-if="p.proof.photos?.length" class="flex gap-2 flex-wrap">
              <img
                v-for="(src, i) in p.proof.photos"
                :key="i"
                :src="src"
                alt=""
                class="w-20 h-20 object-cover rounded-btn border border-line"
              />
            </div>
            <p v-else class="text-xs text-cui-warn font-bold">No photos captured.</p>
            <p v-if="p.proof.note" class="text-xs text-ink-2 mt-2">{{ p.proof.note }}</p>
          </template>
          <p v-else class="text-xs text-ink-3">Not captured yet.</p>
        </div>
      </div>

      <!-- Append-only trail: who moved it and when. -->
      <h2 class="font-bold text-navy-1 mb-2">Event trail</h2>
      <div class="bg-white border border-line rounded-card overflow-hidden">
        <table class="w-full text-sm">
          <thead class="bg-warm text-ink-3 text-[11px] uppercase tracking-wider">
            <tr>
              <th class="text-left px-4 py-2.5">When</th>
              <th class="text-left px-4 py-2.5">Status</th>
              <th class="text-left px-4 py-2.5">By</th>
              <th class="text-left px-4 py-2.5">Note</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-line">
            <tr v-for="e in run.events" :key="e.id">
              <td class="px-4 py-2.5 whitespace-nowrap">{{ when(e.at) }}</td>
              <td class="px-4 py-2.5">{{ STATUS_COPY[e.status] }}</td>
              <td class="px-4 py-2.5 text-ink-3">{{ e.byName ?? e.byRole ?? 'system' }}</td>
              <td class="px-4 py-2.5 text-ink-3">{{ e.note ?? '—' }}</td>
            </tr>
            <tr v-if="!run.events?.length">
              <td colspan="4" class="px-4 py-3 text-ink-3">No events recorded.</td>
            </tr>
          </tbody>
        </table>
      </div>
    </template>
  </section>
</template>
