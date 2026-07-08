<script setup lang="ts">
// Flat profile row — no card border, no shadow. Sits in a list with
// hairline dividers separating siblings. The whole row is the tap
// target; "Set as default" lives as a small inline action that stops
// propagation.
import { computed } from 'vue';
import { completionPercent, measuredCount } from '@/utils/measurements';
import { ZONES } from '@/data/measurement-zones';
import { formatTimeAgo } from '@/utils/format';
import type { MeasurementProfile } from '@/types/domain';

interface Props {
  profile: MeasurementProfile;
}
const props = defineProps<Props>();
defineEmits<{
  open: [id: string];
  makeDefault: [id: string];
}>();

const pct = computed(() => completionPercent(props.profile));
const filled = computed(() => measuredCount(props.profile));
const total = ZONES.length;
</script>

<template>
  <article
    class="px-5 py-4 border-b border-cui-line cursor-pointer hover:bg-cui-panel transition-colors"
    @click="$emit('open', profile.id)"
  >
    <header class="flex items-center justify-between gap-3 mb-2">
      <div class="flex items-center gap-2 min-w-0">
        <h3 class="text-sm font-bold text-cui-ink truncate">{{ profile.label }}</h3>
        <span
          v-if="profile.isDefault"
          class="text-xs font-medium tracking-wide px-2 py-0.5 rounded-md bg-cui-accent/10 text-cui-accent-deep shrink-0"
        >
          DEFAULT
        </span>
      </div>
      <button
        v-if="!profile.isDefault"
        type="button"
        class="text-xs font-semibold text-cui-accent hover:text-cui-accent-deep shrink-0 transition-colors"
        @click.stop="$emit('makeDefault', profile.id)"
      >
        Set as default
      </button>
    </header>

    <!-- Thin progress bar. Accent while in-progress, ok-green at 100%. -->
    <div class="h-1 bg-cui-line rounded-full overflow-hidden">
      <div
        class="h-full transition-[width] duration-500"
        :class="pct >= 100 ? 'bg-cui-ok' : 'bg-cui-accent'"
        :style="{ width: `${pct}%` }"
      />
    </div>

    <div class="flex items-baseline justify-between text-xs mt-2">
      <span class="text-cui-mute">
        <span class="font-bold text-cui-ink tabular-nums">{{ filled }}</span> of
        <span class="tabular-nums">{{ total }}</span> measured · {{ profile.unitPreference }}
      </span>
      <span class="text-cui-mute">Updated {{ formatTimeAgo(profile.updatedAt) }}</span>
    </div>
  </article>
</template>
