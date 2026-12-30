<script setup lang="ts">
// The active run — the screen a rider actually works from.
//
// State machine: assigned → picked-up → in-transit → delivered, plus a
// failure exit at any point. Each transition needs proof; on RENTAL legs the
// photos are mandatory at both ends, because the deposit and the damage-claim
// window turn on the item's condition when it left versus when it came back.
//
// Everything a rider needs mid-run is one tap away: who to call, where to go,
// and the ITT-S- code the two of them read to each other at handover.
defineOptions({ name: 'RiderRunPage' });
import { computed, onActivated, ref } from 'vue';
import TopBar from '@/components/layout/TopBar.vue';
import { usePageRefresh } from '@/composables/usePageRefresh';
import AppEmptyState from '@/components/ui/AppEmptyState.vue';
import AppBottomSheet from '@/components/ui/AppBottomSheet.vue';
import AppButton from '@/components/ui/AppButton.vue';
import AppInput from '@/components/ui/AppInput.vue';
import PhotoUploader from '@/components/ui/PhotoUploader.vue';
import BottomActionBar from '@/components/layout/BottomActionBar.vue';
import { riderRunApi, type ProofInput } from '@/services/api/shipments';
import { useUiStore } from '@/stores/ui';
import { isServerGap, toastUserError } from '@/utils/user-error';
import { formatNaira } from '@/utils/format';
import { LEG_COPY, STATUS_COPY, proofPhotosRequired } from '@/utils/shipments';
import type { Shipment, ShipmentParty } from '@/types/domain';

const ui = useUiStore();

const run = ref<Shipment | null>(null);
const loading = ref(true);
const backendMissing = ref(false);
const working = ref(false);

// Proof sheet state, shared by pickup and dropoff.
type ProofMode = 'pickup' | 'dropoff' | 'fail';
const proofMode = ref<ProofMode | null>(null);
const photos = ref<string[]>([]);
const photoRefs = ref<{ id?: string; url: string }[]>([]);
const recipientName = ref('');
const note = ref('');
const failReason = ref('');

async function load(): Promise<void> {
  try {
    run.value = await riderRunApi.active();
    backendMissing.value = false;
  } catch (err) {
    if (isServerGap(err)) {
      backendMissing.value = true;
      return;
    }
    toastUserError(ui, err, "Couldn't load your run.", 'rider:run');
  } finally {
    loading.value = false;
  }
}
void load();
onActivated(() => void load());

const photosRequired = computed(() => (run.value ? proofPhotosRequired(run.value.leg) : false));

/** Which party the rider is dealing with at this moment. */
const currentParty = computed<ShipmentParty | null>(() => {
  if (!run.value) return null;
  return run.value.status === 'assigned' ? run.value.pickup : run.value.dropoff;
});

const nextAction = computed<{ mode: ProofMode; label: string } | null>(() => {
  const s = run.value?.status;
  if (s === 'assigned') return { mode: 'pickup', label: 'Confirm pickup' };
  if (s === 'picked-up' || s === 'in-transit')
    return { mode: 'dropoff', label: 'Confirm delivery' };
  return null;
});

function openProof(mode: ProofMode): void {
  proofMode.value = mode;
  photos.value = [];
  photoRefs.value = [];
  recipientName.value = '';
  note.value = '';
  failReason.value = '';
}

const photoIds = computed(() =>
  photoRefs.value.map((r) => r.id).filter((id): id is string => Boolean(id)),
);

const canSubmitProof = computed(() => {
  if (proofMode.value === 'fail') return failReason.value.trim().length >= 3;
  if (photosRequired.value) return photoIds.value.length > 0;
  return true;
});

async function submitProof(): Promise<void> {
  if (!run.value || working.value || !canSubmitProof.value) return;
  const mode = proofMode.value;
  if (!mode) return;
  working.value = true;
  const proof: ProofInput = {
    photos: photoIds.value,
    recipientName: recipientName.value.trim() || undefined,
    note: note.value.trim() || undefined,
  };
  try {
    if (mode === 'pickup') {
      run.value = await riderRunApi.confirmPickup(run.value.id, proof);
      ui.toast('Pickup confirmed', 'success');
    } else if (mode === 'dropoff') {
      run.value = await riderRunApi.confirmDelivery(run.value.id, proof);
      ui.toast('Delivered — nice work', 'success');
    } else {
      run.value = await riderRunApi.reportFailure(
        run.value.id,
        failReason.value.trim(),
        photoIds.value,
      );
      ui.toast('Reported. Ops will pick this up.', 'info');
    }
    proofMode.value = null;
    await load();
  } catch (err) {
    toastUserError(ui, err, "Couldn't save that just now.", `rider:${mode}`);
  } finally {
    working.value = false;
  }
}

const legLabel = computed(() => (run.value ? LEG_COPY[run.value.leg].label : 'Run'));

usePageRefresh(load);
</script>

<template>
  <TopBar title="Active run" back-fallback="/rider" />

  <AppEmptyState
    v-if="backendMissing"
    icon="orders"
    title="Deliveries aren't live yet"
    body="The rider network is being switched on. You'll work your runs from this screen once it does."
  />

  <AppEmptyState
    v-else-if="!loading && !run"
    icon="orders"
    title="No active run"
    body="Accept a run from the Runs tab and it'll open here."
  />

  <template v-else-if="run">
    <!-- Handover code: the thing both parties read aloud. Biggest text on
         the page for a reason — it's used standing in the sun, one-handed. -->
    <section class="px-5 py-4 bg-cui-ink text-white">
      <div class="text-[11px] font-bold tracking-[0.16em] text-white/60">HANDOVER CODE</div>
      <div class="font-display text-3xl font-bold tracking-wide mt-1">{{ run.fashionId }}</div>
      <div class="text-xs text-white/70 mt-1">{{ legLabel }} · {{ STATUS_COPY[run.status] }}</div>
    </section>

    <section class="px-5 py-4 bg-white border-b border-cui-line">
      <div class="text-sm font-bold text-cui-ink">{{ run.itemSummary }}</div>
      <div class="text-xs text-cui-body mt-1 tabular-nums">
        You earn {{ formatNaira(run.riderFee) }}
        <span v-if="run.distanceKm != null">· {{ run.distanceKm }} km</span>
      </div>
    </section>

    <!-- Who the rider is dealing with right now. -->
    <section v-if="currentParty" class="px-5 py-4 bg-white border-b border-cui-line">
      <div class="text-[11px] font-bold tracking-[0.12em] text-cui-mute">
        {{ run.status === 'assigned' ? 'COLLECT FROM' : 'DELIVER TO' }}
      </div>
      <div class="text-base font-bold text-cui-ink mt-1">{{ currentParty.name }}</div>
      <p v-if="currentParty.address" class="text-sm text-cui-body mt-0.5 leading-relaxed">
        {{ currentParty.address.line1
        }}<span v-if="currentParty.address.line2">, {{ currentParty.address.line2 }}</span
        >, {{ currentParty.address.city }}, {{ currentParty.address.state }}
      </p>
      <p v-if="currentParty.directions" class="text-xs text-cui-mute mt-1 leading-relaxed">
        {{ currentParty.directions }}
      </p>
      <a
        v-if="currentParty.phone"
        :href="`tel:${currentParty.phone}`"
        class="inline-flex items-center gap-2 mt-3 h-11 px-4 rounded-btn border-[1.5px] border-cui-accent text-cui-accent text-sm font-bold"
      >
        Call {{ currentParty.name.split(' ')[0] }}
      </a>
    </section>

    <section v-if="photosRequired" class="px-5 py-3">
      <div
        class="px-3.5 py-2.5 rounded-card bg-cui-warn/10 border border-cui-warn/25 text-xs text-cui-body leading-relaxed"
      >
        This is a rental. Photograph the item at
        <strong class="text-cui-ink">both</strong> pickup and delivery — the deposit depends on
        showing what condition it was in.
      </div>
    </section>

    <section class="px-5 py-4">
      <button type="button" class="text-xs font-bold text-cui-err" @click="openProof('fail')">
        Can't complete this run
      </button>
    </section>

    <BottomActionBar v-if="nextAction">
      <button
        type="button"
        class="w-full h-12 rounded-btn bg-cui-accent text-white text-sm font-bold tap-press"
        @click="openProof(nextAction.mode)"
      >
        {{ nextAction.label }}
      </button>
    </BottomActionBar>
  </template>

  <!-- Proof / failure sheet -->
  <AppBottomSheet
    :model-value="proofMode !== null"
    :title="
      proofMode === 'fail'
        ? 'What went wrong?'
        : proofMode === 'pickup'
          ? 'Confirm pickup'
          : 'Confirm delivery'
    "
    :sub="
      proofMode === 'fail'
        ? 'Ops will follow up with both sides.'
        : photosRequired
          ? 'A photo of the item is required on rentals.'
          : 'A photo helps if anything is queried later.'
    "
    @update:model-value="proofMode = null"
  >
    <div class="grid gap-3">
      <AppInput
        v-if="proofMode === 'fail'"
        v-model="failReason"
        label="Reason"
        placeholder="Nobody at the address, item not ready…"
      />
      <AppInput
        v-else
        v-model="recipientName"
        label="Who received it?"
        placeholder="Name (optional)"
      />

      <PhotoUploader
        v-model="photos"
        :max="4"
        kind="dispute"
        :label="photosRequired ? 'Photos (required)' : 'Photos (optional)'"
        hint="Show the item's condition. Up to 4 photos."
        @update:refs="(refs) => (photoRefs = refs)"
      />

      <AppInput v-if="proofMode !== 'fail'" v-model="note" label="Note" placeholder="Optional" />

      <p
        v-if="photosRequired && !photoIds.length && proofMode !== 'fail'"
        class="text-xs text-cui-warn"
      >
        Add at least one photo to continue.
      </p>

      <AppButton
        :variant="proofMode === 'fail' ? 'ghost' : 'primary'"
        :disabled="!canSubmitProof || working"
        :loading="working"
        @click="submitProof"
      >
        {{ proofMode === 'fail' ? 'Report problem' : 'Confirm' }}
      </AppButton>
    </div>
  </AppBottomSheet>
</template>
