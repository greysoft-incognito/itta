<script setup lang="ts">
/**
 * The client's measurements, as released to the tailor sewing for them
 * (BACKEND_TODO §8.aa).
 *
 * This screen used to say the numbers were unavailable, because they were —
 * there was no endpoint releasing a client's profile to a provider. There is
 * now, so this renders the real values.
 *
 * Three things it refuses to gloss over, because a tailor is about to cut cloth
 * against them:
 *
 * - Which zones are MISSING, named individually. A completion percentage tells
 *   a tailor they are short without telling them of what.
 * - Which values were ESTIMATED from a photo rather than measured with a tape,
 *   and how confident the estimator was. A `low` estimate is a real warning.
 * - Whether these are the numbers AGREED at request time (`snapshot`) or the
 *   client's current profile (`live`), which can have moved since.
 */
import { computed } from 'vue';

import TIcon from '@/components/tailor/icons/TIcon.vue';
import { ZONE_BY_KEY, ZONE_GROUP_LABELS, cmToIn } from '@/data/measurement-zones';
import type { ReleasedMeasurements } from '@/services/api/measurements';
import type { MeasurementZone } from '@/types/domain';

const props = defineProps<{
  data: ReleasedMeasurements | null;
  loading?: boolean;
  /** Set when the read was refused — an order that has closed, most often. */
  unavailableReason?: string | null;
}>();

interface Row {
  zone: MeasurementZone;
  label: string;
  display: string;
  estimated: 'high' | 'low' | null;
}

const groups = computed<{ category: string; label: string; rows: Row[] }[]>(() => {
  if (!props.data) return [];

  return props.data.zones.map((group) => ({
    category: group.category,
    label: ZONE_GROUP_LABELS[group.category] ?? group.category,
    rows: Object.entries(group.values)
      .filter(([, cm]) => typeof cm === 'number')
      .map(([zone, cm]) => {
        const key = zone as MeasurementZone;

        return {
          zone: key,
          label: ZONE_BY_KEY[key]?.label ?? key,
          display: format(cm as number),
          estimated: props.data?.estimatedConfidence?.[key] ?? null,
        };
      }),
  }));
});

/**
 * Values are stored in centimetres. The unit here is the CLIENT's preference —
 * the tailor reads the body in the terms it was recorded in, rather than having
 * a converted number silently substituted.
 */
function format(cm: number): string {
  if (props.data?.unit === 'in') return `${cmToIn(cm).toFixed(1)}"`;

  return `${Number(cm.toFixed(1))} cm`;
}

const estimatedCount = computed(() => props.data?.estimatedZones.length ?? 0);
const missing = computed(() => props.data?.missingZones ?? []);

const capturedLabel = computed(() => {
  if (!props.data?.capturedAt) return null;
  const when = new Date(props.data.capturedAt).toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  return props.data.source === 'snapshot'
    ? `Agreed with this request on ${when}`
    : `The client's current profile, last updated ${when}`;
});
</script>

<template>
  <section class="px-5 mt-6">
    <div class="flex items-center justify-between mb-2">
      <h2 class="tui-h2">Measurements</h2>
      <span v-if="data" class="tui-cap text-tui-mute"> {{ data.completion }}% complete </span>
    </div>

    <!-- Loading -->
    <div v-if="loading" class="tui-card">
      <div class="tui-cap text-tui-mute">Loading the client's measurements…</div>
    </div>

    <!-- Refused: almost always an order that has closed, which is by design —
         access lapses with the commission rather than lingering. -->
    <div v-else-if="unavailableReason" class="tui-card flex items-start gap-3">
      <span
        class="w-10 h-10 rounded-xl bg-tui-warn/10 grid place-items-center text-tui-warn shrink-0"
      >
        <TIcon name="ruler" :size="20" />
      </span>
      <div class="min-w-0">
        <div class="text-sm leading-5 font-semibold text-tui-ink">Not available</div>
        <p class="tui-cap text-tui-mute mt-1 leading-relaxed">{{ unavailableReason }}</p>
      </div>
    </div>

    <!-- The client genuinely has no profile yet. Saying so plainly beats an
         empty grid, which reads as a loading failure. -->
    <div v-else-if="data && !data.zones.length" class="tui-card flex items-start gap-3">
      <span
        class="w-10 h-10 rounded-xl bg-tui-warn/10 grid place-items-center text-tui-warn shrink-0"
      >
        <TIcon name="ruler" :size="20" />
      </span>
      <div class="min-w-0">
        <div class="text-sm leading-5 font-semibold text-tui-ink">No measurements saved</div>
        <p class="tui-cap text-tui-mute mt-1 leading-relaxed">
          This client has not saved any measurements yet. Confirm them directly before cutting.
        </p>
      </div>
    </div>

    <div v-else-if="data" class="tui-card !p-0 overflow-hidden">
      <div v-if="capturedLabel" class="px-4 pt-4">
        <div class="tui-cap text-tui-mute">
          {{ data.profileLabel ? `${data.profileLabel} · ` : '' }}{{ capturedLabel }}
        </div>
      </div>

      <div v-for="group in groups" :key="group.category" class="px-4 pt-4">
        <div class="tui-eyebrow">{{ group.label }}</div>
        <dl class="mt-2 grid grid-cols-2 gap-x-4 gap-y-2">
          <div
            v-for="row in group.rows"
            :key="row.zone"
            class="flex items-baseline justify-between gap-2 min-w-0"
          >
            <dt class="tui-cap text-tui-mute truncate">{{ row.label }}</dt>
            <dd class="text-sm font-semibold tabular-nums text-tui-ink shrink-0">
              {{ row.display }}
              <span
                v-if="row.estimated"
                :class="[
                  'ml-1 align-middle text-[10px] font-bold uppercase tracking-wide',
                  row.estimated === 'low' ? 'text-tui-warn' : 'text-tui-mute',
                ]"
                :title="
                  row.estimated === 'low'
                    ? 'Estimated from a photo, low confidence — confirm before cutting'
                    : 'Estimated from a photo'
                "
              >
                est
              </span>
            </dd>
          </div>
        </dl>
      </div>

      <!-- Estimates and gaps are stated together at the foot, so the tailor
           leaves this card knowing exactly what still needs confirming. -->
      <div v-if="estimatedCount || missing.length" class="mt-4 border-t border-tui-line">
        <div v-if="estimatedCount" class="px-4 py-3 flex items-start gap-2">
          <TIcon name="alert" :size="16" class="text-tui-warn shrink-0 mt-0.5" />
          <p class="tui-cap text-tui-mute leading-relaxed">
            <span class="font-semibold text-tui-ink">
              {{ estimatedCount }} value{{ estimatedCount === 1 ? '' : 's' }} estimated from a photo
            </span>
            — marked <span class="font-bold">est</span> above. Confirm these with the client before
            cutting.
          </p>
        </div>

        <div
          v-if="missing.length"
          class="px-4 py-3 flex items-start gap-2 border-t border-tui-line"
        >
          <TIcon name="ruler" :size="16" class="text-tui-mute shrink-0 mt-0.5" />
          <p class="tui-cap text-tui-mute leading-relaxed">
            <span class="font-semibold text-tui-ink">
              {{ missing.length }} zone{{ missing.length === 1 ? '' : 's' }} not measured:
            </span>
            {{ missing.map((zone) => zone.label).join(', ') }}
          </p>
        </div>
      </div>
    </div>
  </section>
</template>
