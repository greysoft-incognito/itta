<script setup lang="ts">
// One delivery run, as a rider sees it before deciding. Leads with the two
// things that drive the decision — what it pays and how far — then where
// it starts and ends.
import { computed } from 'vue';
import { formatNaira } from '@/utils/format';
import { LEG_COPY, STATUS_COPY, statusTone } from '@/utils/shipments';
import type { Shipment } from '@/types/domain';

const props = defineProps<{
  run: Shipment;
  /** Offers show an Accept button; the active run just opens. */
  showAccept?: boolean;
  accepting?: boolean;
}>();

defineEmits<{ accept: []; open: [] }>();

const legLabel = computed(() => LEG_COPY[props.run.leg].label);

const toneClass = computed(() => {
  const tone = statusTone(props.run.status);
  return {
    ok: 'text-cui-ok bg-cui-ok/10',
    warn: 'text-cui-warn bg-cui-warn/10',
    err: 'text-cui-err bg-cui-err/10',
    mute: 'text-cui-mute bg-cui-panel',
  }[tone];
});

/** Rentals need condition photos at both ends — worth flagging up front. */
const isRental = computed(
  () => props.run.leg === 'rental-out' || props.run.leg === 'rental-return',
);
</script>

<template>
  <article
    class="bg-white border border-cui-line rounded-card p-4 tap-press"
    role="button"
    tabindex="0"
    @click="$emit('open')"
    @keydown.enter="$emit('open')"
  >
    <div class="flex items-start justify-between gap-3">
      <div class="min-w-0">
        <div class="text-[11px] font-bold tracking-[0.12em] text-cui-mute">
          {{ legLabel.toUpperCase() }}
        </div>
        <div class="text-sm font-bold text-cui-ink mt-0.5 truncate">{{ run.itemSummary }}</div>
      </div>
      <div class="text-right shrink-0">
        <div class="text-base font-bold text-cui-ink tabular-nums">
          {{ formatNaira(run.riderFee) }}
        </div>
        <div v-if="run.distanceKm != null" class="text-[11px] text-cui-mute tabular-nums">
          {{ run.distanceKm }} km
        </div>
      </div>
    </div>

    <!-- Pickup → dropoff, as a route rather than two fields. -->
    <div class="mt-3 grid gap-1.5">
      <div class="flex items-start gap-2.5">
        <span class="w-2 h-2 rounded-full bg-cui-accent mt-1.5 shrink-0" />
        <div class="min-w-0 text-xs">
          <span class="font-bold text-cui-ink">{{ run.pickup.name }}</span>
          <span v-if="run.pickup.address" class="text-cui-body">
            · {{ run.pickup.address.city }}
          </span>
        </div>
      </div>
      <div class="flex items-start gap-2.5">
        <span class="w-2 h-2 rounded-full bg-cui-ok mt-1.5 shrink-0" />
        <div class="min-w-0 text-xs">
          <span class="font-bold text-cui-ink">{{ run.dropoff.name }}</span>
          <span v-if="run.dropoff.address" class="text-cui-body">
            · {{ run.dropoff.address.city }}
          </span>
        </div>
      </div>
    </div>

    <div class="mt-3 flex items-center gap-2 flex-wrap">
      <span :class="['text-[11px] font-bold px-2 py-1 rounded-btn', toneClass]">
        {{ STATUS_COPY[run.status] }}
      </span>
      <span
        v-if="isRental"
        class="text-[11px] font-bold px-2 py-1 rounded-btn text-cui-warn bg-cui-warn/10"
      >
        PHOTOS REQUIRED
      </span>
      <span class="text-[11px] text-cui-mute font-medium tabular-nums ml-auto">
        {{ run.fashionId }}
      </span>
    </div>

    <button
      v-if="showAccept"
      type="button"
      class="mt-3 w-full h-11 rounded-btn bg-cui-accent text-white text-sm font-bold disabled:opacity-50 tap-press"
      :disabled="accepting"
      @click.stop="$emit('accept')"
    >
      {{ accepting ? 'Accepting…' : 'Accept run' }}
    </button>
  </article>
</template>
