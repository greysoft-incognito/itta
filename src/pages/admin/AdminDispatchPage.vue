<script setup lang="ts">
// Dispatch board — the ops screen for the rider network (§8.z).
//
// The job this does that nothing else can: surface runs the POOL didn't
// take. A rider network fails quietly — an unassigned run just sits there,
// and the client only finds out when their delivery never arrives. So
// unassigned runs lead, sorted by how long they've been waiting, and ops can
// force-assign against the roster.
//
// Backend NOT LANDED: the board degrades to a plain "not live yet" panel
// instead of an error.
import { computed, ref } from 'vue';
import { RouterLink } from 'vue-router';
import { dispatchApi, shipmentsApi } from '@/services/api/shipments';
import { ridersApi } from '@/services/api/riders';
import { useUiStore } from '@/stores/ui';
import { isServerGap, toastUserError } from '@/utils/user-error';
import { formatNaira } from '@/utils/format';
import { LEG_COPY, STATUS_COPY, isLive, statusTone } from '@/utils/shipments';
import type { Rider, Shipment } from '@/types/domain';

const ui = useUiStore();

const rows = ref<Shipment[]>([]);
const riders = ref<Rider[]>([]);
const loading = ref(true);
const backendMissing = ref(false);
const busyId = ref<string | null>(null);
const legFilter = ref('');
const cityFilter = ref('');

async function load(): Promise<void> {
  loading.value = true;
  try {
    const res = await dispatchApi.board({
      perPage: 100,
      leg: (legFilter.value || undefined) as Shipment['leg'] | undefined,
      city: cityFilter.value || undefined,
    });
    rows.value = res.data;
    backendMissing.value = false;
    // Roster only matters for the assign picker; a failure there shouldn't
    // take the board down with it.
    riders.value = await ridersApi
      .list({ perPage: 100, availableOnly: true })
      .then((r) => r.data)
      .catch(() => []);
  } catch (err) {
    if (isServerGap(err)) {
      backendMissing.value = true;
      return;
    }
    toastUserError(ui, err, "Couldn't load the dispatch board.", 'admin:dispatch');
  } finally {
    loading.value = false;
  }
}
void load();

/** Waiting longest first — an unassigned run is the thing that goes wrong. */
const unassigned = computed(() =>
  rows.value
    .filter((s) => s.status === 'unassigned')
    .sort((a, b) => a.requestedAt.localeCompare(b.requestedAt)),
);
const live = computed(() => rows.value.filter((s) => isLive(s.status)));
const stalled = computed(() => rows.value.filter((s) => s.status === 'failed'));

/** Minutes a run has been sitting unclaimed. Drives the urgency colour. */
function waitingMinutes(s: Shipment): number {
  return Math.max(0, Math.round((Date.now() - new Date(s.requestedAt).getTime()) / 60000));
}
function waitTone(mins: number): string {
  if (mins >= 60) return 'text-cui-err font-bold';
  if (mins >= 20) return 'text-cui-warn font-bold';
  return 'text-ink-3';
}

const toneClass: Record<string, string> = {
  ok: 'text-cui-ok bg-cui-ok/10',
  warn: 'text-cui-warn bg-cui-warn/10',
  err: 'text-cui-err bg-cui-err/10',
  mute: 'text-ink-3 bg-warm',
};

async function assign(shipment: Shipment, riderId: string): Promise<void> {
  if (!riderId || busyId.value) return;
  busyId.value = shipment.id;
  try {
    await dispatchApi.assign(shipment.id, riderId);
    ui.toast('Rider assigned', 'success');
    await load();
  } catch (err) {
    toastUserError(ui, err, "Couldn't assign that rider.", 'admin:assign');
  } finally {
    busyId.value = null;
  }
}

async function unassign(shipment: Shipment): Promise<void> {
  if (busyId.value) return;
  busyId.value = shipment.id;
  try {
    await dispatchApi.unassign(shipment.id, 'Reassigned by ops');
    ui.toast('Run returned to the pool', 'info');
    await load();
  } catch (err) {
    toastUserError(ui, err, "Couldn't unassign that run.", 'admin:unassign');
  } finally {
    busyId.value = null;
  }
}

async function cancelRun(shipment: Shipment): Promise<void> {
  if (busyId.value) return;
  busyId.value = shipment.id;
  try {
    await shipmentsApi.cancel(shipment.id, 'Cancelled by ops');
    ui.toast('Run cancelled', 'info');
    await load();
  } catch (err) {
    toastUserError(ui, err, "Couldn't cancel that run.", 'admin:cancel-run');
  } finally {
    busyId.value = null;
  }
}
</script>

<template>
  <section class="px-8 py-6">
    <h1 class="font-display text-2xl font-bold text-navy-1 mb-1">Dispatch</h1>
    <p class="text-sm text-ink-3 mb-4">
      Runs nobody has accepted come first — a rider network fails quietly, and an
      unclaimed run is what the client feels as a late delivery.
    </p>

    <div
      v-if="backendMissing"
      class="bg-white border border-line rounded-card px-5 py-6 text-sm text-ink-2"
    >
      <div class="font-bold text-navy-1 mb-1">Deliveries aren't live yet</div>
      The rider endpoints (§8.z) haven't shipped. This board fills in as soon as
      they do.
    </div>

    <template v-else>
      <div class="flex gap-2 mb-4">
        <select
          v-model="legFilter"
          class="bg-white border border-line rounded-btn px-3 py-2 text-sm"
          @change="load"
        >
          <option value="">All legs</option>
          <option v-for="(copy, leg) in LEG_COPY" :key="leg" :value="leg">{{ copy.label }}</option>
        </select>
        <input
          v-model="cityFilter"
          placeholder="City"
          class="bg-white border border-line rounded-btn px-3 py-2 text-sm"
          @keyup.enter="load"
        />
        <button
          type="button"
          class="px-3.5 py-1.5 rounded-full text-sm font-bold border border-line bg-white text-ink-2"
          @click="load"
        >
          Refresh
        </button>
      </div>

      <p v-if="loading" class="text-sm text-ink-3">Loading…</p>

      <template v-else>
        <!-- Unassigned: the whole reason this page exists. -->
        <h2 class="font-bold text-navy-1 mt-2 mb-2">
          Waiting for a rider
          <span v-if="unassigned.length" class="text-cui-err">({{ unassigned.length }})</span>
        </h2>
        <p v-if="!unassigned.length" class="text-sm text-ink-3 mb-6">
          Nothing waiting. Every run has a rider.
        </p>
        <div v-else class="bg-white border border-line rounded-card overflow-hidden mb-8">
          <table class="w-full text-sm">
            <thead class="bg-warm text-ink-3 text-[11px] uppercase tracking-wider">
              <tr>
                <th class="text-left px-4 py-2.5">Code</th>
                <th class="text-left px-4 py-2.5">Leg</th>
                <th class="text-left px-4 py-2.5">Item</th>
                <th class="text-left px-4 py-2.5">From → to</th>
                <th class="text-left px-4 py-2.5">Waiting</th>
                <th class="text-left px-4 py-2.5">Fee</th>
                <th class="text-left px-4 py-2.5">Assign</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-line">
              <tr v-for="s in unassigned" :key="s.id">
                <td class="px-4 py-2.5 font-mono text-xs">
                  <RouterLink :to="`/admin/dispatch/${s.id}`" class="text-cui-accent">
                    {{ s.fashionId }}
                  </RouterLink>
                </td>
                <td class="px-4 py-2.5">{{ LEG_COPY[s.leg].label }}</td>
                <td class="px-4 py-2.5">{{ s.itemSummary }}</td>
                <td class="px-4 py-2.5 text-ink-3">
                  {{ s.pickup.name }} → {{ s.dropoff.name }}
                </td>
                <td :class="['px-4 py-2.5 tabular-nums', waitTone(waitingMinutes(s))]">
                  {{ waitingMinutes(s) }}m
                </td>
                <td class="px-4 py-2.5 tabular-nums">{{ formatNaira(s.riderFee) }}</td>
                <td class="px-4 py-2.5">
                  <select
                    class="border border-line rounded-btn px-2 py-1 text-xs"
                    :disabled="busyId === s.id || !riders.length"
                    @change="assign(s, ($event.target as HTMLSelectElement).value)"
                  >
                    <option value="">
                      {{ riders.length ? 'Pick a rider…' : 'No riders online' }}
                    </option>
                    <option v-for="r in riders" :key="r.id" :value="r.id">
                      {{ r.name }} · {{ r.city }}
                    </option>
                  </select>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- Failed runs need a human before anything else moves. -->
        <template v-if="stalled.length">
          <h2 class="font-bold text-cui-err mt-2 mb-2">Failed ({{ stalled.length }})</h2>
          <div class="bg-white border border-cui-err/30 rounded-card overflow-hidden mb-8">
            <table class="w-full text-sm">
              <tbody class="divide-y divide-line">
                <tr v-for="s in stalled" :key="s.id">
                  <td class="px-4 py-2.5 font-mono text-xs">
                    <RouterLink :to="`/admin/dispatch/${s.id}`" class="text-cui-accent">
                      {{ s.fashionId }}
                    </RouterLink>
                  </td>
                  <td class="px-4 py-2.5">{{ s.itemSummary }}</td>
                  <td class="px-4 py-2.5 text-cui-err">{{ s.failureReason ?? 'No reason given' }}</td>
                  <td class="px-4 py-2.5 text-right">
                    <button
                      type="button"
                      class="text-xs font-bold text-cui-accent"
                      :disabled="busyId === s.id"
                      @click="unassign(s)"
                    >
                      Re-offer
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </template>

        <!-- In flight. -->
        <h2 class="font-bold text-navy-1 mt-2 mb-2">In flight ({{ live.length }})</h2>
        <p v-if="!live.length" class="text-sm text-ink-3">No runs in progress.</p>
        <div v-else class="bg-white border border-line rounded-card overflow-hidden">
          <table class="w-full text-sm">
            <thead class="bg-warm text-ink-3 text-[11px] uppercase tracking-wider">
              <tr>
                <th class="text-left px-4 py-2.5">Code</th>
                <th class="text-left px-4 py-2.5">Rider</th>
                <th class="text-left px-4 py-2.5">Item</th>
                <th class="text-left px-4 py-2.5">Status</th>
                <th class="px-4 py-2.5"></th>
              </tr>
            </thead>
            <tbody class="divide-y divide-line">
              <tr v-for="s in live" :key="s.id">
                <td class="px-4 py-2.5 font-mono text-xs">
                  <RouterLink :to="`/admin/dispatch/${s.id}`" class="text-cui-accent">
                    {{ s.fashionId }}
                  </RouterLink>
                </td>
                <td class="px-4 py-2.5">{{ s.rider?.name ?? '—' }}</td>
                <td class="px-4 py-2.5">{{ s.itemSummary }}</td>
                <td class="px-4 py-2.5">
                  <span
                    :class="[
                      'text-[11px] font-bold px-2 py-1 rounded-btn',
                      toneClass[statusTone(s.status)],
                    ]"
                  >
                    {{ STATUS_COPY[s.status] }}
                  </span>
                </td>
                <td class="px-4 py-2.5 text-right whitespace-nowrap">
                  <button
                    type="button"
                    class="text-xs font-bold text-cui-accent mr-3"
                    :disabled="busyId === s.id"
                    @click="unassign(s)"
                  >
                    Unassign
                  </button>
                  <button
                    type="button"
                    class="text-xs font-bold text-cui-err"
                    :disabled="busyId === s.id"
                    @click="cancelRun(s)"
                  >
                    Cancel
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </template>
    </template>
  </section>
</template>
