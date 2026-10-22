<script setup lang="ts">
// One rider, everything ops needs: contact, duty status, the run in hand, what
// they've earned, and every run they've done. Suspend or restore from here.
import { computed, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { invalidateCache } from 'alova';
import { useRequest, useWatcher } from '@/services/alova';
import { ridersApi } from '@/services/api/riders';
import AdminPageHeader from '@/components/admin/AdminPageHeader.vue';
import AdminPagination from '@/components/admin/AdminPagination.vue';
import ConfirmSheet from '@/components/ui/ConfirmSheet.vue';
import { useUiStore } from '@/stores/ui';
import { formatNaira } from '@/utils/format';
import { LEG_COPY, STATUS_COPY, statusTone } from '@/utils/shipments';
import { toastUserError } from '@/utils/user-error';
import type { RiderVehicle } from '@/types/domain';

const route = useRoute();
const ui = useUiStore();
const id = computed(() => route.params.id as string);

const VEHICLE_LABEL: Record<RiderVehicle, string> = {
  bike: 'Motorbike',
  car: 'Car',
  van: 'Van',
  foot: 'On foot',
};

const toneClass: Record<string, string> = {
  ok: 'text-cui-ok bg-cui-ok/10',
  warn: 'text-cui-warn bg-cui-warn/10',
  err: 'text-cui-err bg-cui-err/10',
  mute: 'text-ink-3 bg-warm',
};

const {
  data: rider,
  loading,
  send: reloadRider,
} = useWatcher(() => ridersApi.detail(id.value), [id], { immediate: true });

const { data: active } = useWatcher(
  () => ridersApi.runs(id.value, { status: 'active', perPage: 1 }),
  [id],
  { immediate: true, initialData: { data: [], meta: { total: 0 } } },
);
const currentRun = computed(() => active.value?.data?.[0] ?? null);

// Run history: everything they've finished, newest first.
const page = ref(1);
const pageSize = 20;
watch(id, () => (page.value = 1));
const { data: history, loading: historyLoading } = useWatcher(
  () => ridersApi.runs(id.value, { status: 'finished', page: page.value, perPage: pageSize }),
  [id, page],
  { immediate: true, initialData: { data: [], meta: { total: 0 } } },
);
const historyTotal = computed(() => history.value?.meta?.total ?? 0);
const pageCount = computed(() => Math.max(1, Math.ceil(historyTotal.value / pageSize)));

// Suspend never deletes: run history is evidence on deliveries and disputes.
const confirming = ref(false);
const { send: setActive, loading: saving } = useRequest(
  (active: boolean) => ridersApi.setActive(id.value, active),
  { immediate: false },
);

async function toggleActive(): Promise<void> {
  if (!rider.value) return;
  const next = !rider.value.active;
  confirming.value = false;
  try {
    await setActive(next);
    ui.toast(next ? 'Rider restored' : 'Rider suspended', 'success');
    await invalidateCache(ridersApi.detail(id.value));
    await reloadRider();
  } catch (error) {
    toastUserError(ui, error, 'Could not update the rider');
  }
}

function when(iso?: string | null): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('en-NG', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
</script>

<template>
  <section class="px-8 py-6 max-w-5xl mx-auto">
    <div v-if="loading && !rider" class="text-ink-3 text-sm py-10">Loading…</div>
    <template v-else-if="rider">
      <AdminPageHeader
        :title="rider.name || 'Rider'"
        :sub="`${VEHICLE_LABEL[rider.vehicle] ?? rider.vehicle} · ${rider.city}`"
        back="/admin/riders"
      />

      <div class="flex flex-wrap items-center gap-2 mb-4">
        <span
          :class="[
            'text-[11px] font-bold px-2 py-1 rounded-btn',
            rider.active ? 'text-cui-ok bg-cui-ok/10' : 'text-cui-err bg-cui-err/10',
          ]"
        >
          {{ rider.active ? 'Active' : 'Suspended' }}
        </span>
        <span
          :class="[
            'text-[11px] font-bold px-2 py-1 rounded-btn',
            rider.online ? 'text-cui-ok bg-cui-ok/10' : 'text-ink-3 bg-warm',
          ]"
        >
          {{ rider.online ? 'On duty' : 'Off duty' }}
        </span>
        <span class="text-[11px] font-bold px-2 py-1 rounded-btn text-ink-3 bg-warm">
          {{ rider.activeShipmentId ? 'On a run' : 'Free' }}
        </span>
        <div class="flex-1" />
        <button
          type="button"
          :disabled="saving"
          :class="[
            'text-sm font-bold px-4 py-2 rounded-btn disabled:opacity-50',
            rider.active ? 'bg-coral text-white' : 'bg-teal text-white',
          ]"
          @click="confirming = true"
        >
          {{ rider.active ? 'Suspend' : 'Restore' }}
        </button>
      </div>

      <div class="grid grid-cols-2 gap-4">
        <div class="bg-white border border-line rounded-card p-4">
          <div class="text-[11px] font-bold text-ink-3 uppercase tracking-wider mb-3">Contact</div>
          <dl class="grid gap-2 text-sm">
            <div class="flex justify-between gap-3">
              <dt class="text-ink-3">Phone</dt>
              <dd>
                <a
                  v-if="rider.phone"
                  :href="`tel:${rider.phone}`"
                  class="font-semibold text-cui-accent"
                >
                  {{ rider.phone }}
                </a>
                <span v-else>—</span>
              </dd>
            </div>
            <div class="flex justify-between gap-3">
              <dt class="text-ink-3">Email</dt>
              <dd class="text-right break-all">{{ rider.email || '—' }}</dd>
            </div>
            <div class="flex justify-between gap-3">
              <dt class="text-ink-3">Vehicle</dt>
              <dd>
                {{ VEHICLE_LABEL[rider.vehicle] ?? rider.vehicle }}
                <span v-if="rider.plateNumber" class="text-ink-3">· {{ rider.plateNumber }}</span>
              </dd>
            </div>
            <div class="flex justify-between gap-3">
              <dt class="text-ink-3">City</dt>
              <dd class="capitalize">{{ rider.city }}</dd>
            </div>
            <div class="flex justify-between gap-3">
              <dt class="text-ink-3">Joined</dt>
              <dd>{{ when(rider.createdAt) }}</dd>
            </div>
          </dl>
        </div>

        <div class="bg-white border border-line rounded-card p-4">
          <div class="text-[11px] font-bold text-ink-3 uppercase tracking-wider mb-3">
            Performance
          </div>
          <dl class="grid gap-2 text-sm">
            <div class="flex justify-between gap-3">
              <dt class="text-ink-3">Earned</dt>
              <dd class="font-semibold tabular-nums">
                {{ formatNaira(rider.earnings?.totalEarned ?? 0) }}
              </dd>
            </div>
            <div class="flex justify-between gap-3">
              <dt class="text-ink-3">Delivered</dt>
              <dd class="tabular-nums">{{ rider.completedRuns }}</dd>
            </div>
            <div class="flex justify-between gap-3">
              <dt class="text-ink-3">Failed</dt>
              <dd :class="['tabular-nums', rider.failedRuns ? 'text-cui-err' : '']">
                {{ rider.failedRuns }}
              </dd>
            </div>
            <div class="flex justify-between gap-3">
              <dt class="text-ink-3">Rating</dt>
              <dd class="tabular-nums">{{ rider.rating ? rider.rating.toFixed(1) : '—' }}</dd>
            </div>
          </dl>
        </div>
      </div>

      <div class="bg-white border border-line rounded-card p-4 mt-4">
        <div class="text-[11px] font-bold text-ink-3 uppercase tracking-wider mb-3">
          Current run
        </div>
        <RouterLink
          v-if="currentRun"
          :to="`/admin/dispatch/${currentRun.id}`"
          class="flex flex-wrap items-center justify-between gap-3 text-sm hover:bg-warm/40 -m-2 p-2 rounded-btn"
        >
          <span>
            <span class="font-semibold">{{
              LEG_COPY[currentRun.leg]?.label ?? currentRun.leg
            }}</span>
            <span class="text-ink-3"> · {{ currentRun.itemSummary }}</span>
          </span>
          <span
            :class="[
              'text-[11px] font-bold px-2 py-1 rounded-btn',
              toneClass[statusTone(currentRun.status)],
            ]"
          >
            {{ STATUS_COPY[currentRun.status] ?? currentRun.status }}
          </span>
        </RouterLink>
        <p v-else class="text-sm text-ink-3">Not carrying a run.</p>
      </div>

      <div class="bg-white border border-line rounded-card overflow-hidden mt-4">
        <div class="px-4 pt-4 text-[11px] font-bold text-ink-3 uppercase tracking-wider">
          Run history <span class="normal-case font-normal">({{ historyTotal }})</span>
        </div>
        <table class="w-full text-sm mt-2">
          <thead class="bg-warm text-ink-3 text-[11px] uppercase tracking-wider">
            <tr>
              <th class="text-left px-4 py-2.5">Run</th>
              <th class="text-left px-4 py-2.5">Status</th>
              <th class="text-left px-4 py-2.5">Fee</th>
              <th class="text-left px-4 py-2.5">Requested</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-line">
            <tr v-for="run in history?.data ?? []" :key="run.id" class="hover:bg-warm/40">
              <td class="px-4 py-2.5">
                <RouterLink :to="`/admin/dispatch/${run.id}`" class="font-semibold text-navy-1">
                  {{ LEG_COPY[run.leg]?.label ?? run.leg }}
                </RouterLink>
                <div class="text-xs text-ink-3">{{ run.itemSummary }}</div>
              </td>
              <td class="px-4 py-2.5">
                <span
                  :class="[
                    'text-[11px] font-bold px-2 py-1 rounded-btn',
                    toneClass[statusTone(run.status)],
                  ]"
                >
                  {{ STATUS_COPY[run.status] ?? run.status }}
                </span>
              </td>
              <td class="px-4 py-2.5 tabular-nums">{{ formatNaira(run.riderFee ?? 0) }}</td>
              <td class="px-4 py-2.5 text-ink-3">{{ when(run.requestedAt) }}</td>
            </tr>
            <tr v-if="!historyLoading && !(history?.data ?? []).length">
              <td colspan="4" class="px-4 py-6 text-center text-ink-3">No finished runs yet.</td>
            </tr>
          </tbody>
        </table>
      </div>

      <AdminPagination
        v-if="pageCount > 1"
        v-model:page="page"
        :page-count="pageCount"
        :total="historyTotal"
        :page-size="pageSize"
        :disabled="historyLoading"
      />
    </template>
  </section>

  <ConfirmSheet
    v-model="confirming"
    :title="rider?.active ? 'Suspend this rider?' : 'Restore this rider?'"
    :body="
      rider?.active
        ? `${rider?.name || 'This rider'} will go off duty and stop receiving runs. Their history is kept.`
        : `${rider?.name || 'This rider'} can go on duty and take runs again.`
    "
    :confirm-label="rider?.active ? 'Suspend' : 'Restore'"
    :variant="rider?.active ? 'danger' : 'default'"
    :loading="saving"
    @confirm="toggleActive"
  />
</template>
