<script setup lang="ts">
import { computed } from 'vue';
import TIcon from '@/components/tailor/icons/TIcon.vue';
import { formatTimeAgo } from '@/utils/format';
import type { Milestone, MilestoneStage } from '@/types/domain';

// Full vertical milestone timeline for the job detail page — tui fork of
// the shared MilestoneTracker. `currentStage` is the latest REACHED stage:
// everything up to it renders done (filled indigo node), the reached stage
// itself is highlighted, later stages are upcoming (hollow, muted).
interface Props {
  milestones: Milestone[];
  currentStage: MilestoneStage;
}
const props = defineProps<Props>();

const currentIdx = computed(() =>
  props.milestones.findIndex((m) => m.stage === props.currentStage),
);

type NodeState = 'done' | 'current' | 'upcoming';
function stateFor(i: number): NodeState {
  if (i < currentIdx.value) return 'done';
  if (i === currentIdx.value) return 'current';
  return 'upcoming';
}
</script>

<template>
  <ol class="relative">
    <li v-for="(m, i) in milestones" :key="m.stage" class="relative flex gap-4 pb-8 last:pb-0">
      <!-- Connector to the next node -->
      <span
        v-if="i < milestones.length - 1"
        :class="[
          'absolute left-3 top-6 bottom-0 w-px -translate-x-1/2',
          stateFor(i) === 'done' ? 'bg-tui-accent' : 'bg-tui-line',
        ]"
        aria-hidden="true"
      />
      <!-- Node -->
      <span
        :class="[
          'relative z-10 w-6 h-6 rounded-full grid place-items-center shrink-0',
          stateFor(i) === 'upcoming'
            ? 'bg-white border-2 border-tui-line'
            : 'bg-tui-accent text-white',
        ]"
      >
        <TIcon v-if="stateFor(i) === 'done'" name="check" :size="12" :stroke-width="2.5" />
        <span v-else-if="stateFor(i) === 'current'" class="w-2 h-2 rounded-full bg-white" />
      </span>
      <!-- Content -->
      <div class="min-w-0 flex-1 -mt-0.5">
        <div class="flex items-baseline justify-between gap-3">
          <span
            :class="[
              'text-sm leading-5',
              stateFor(i) === 'upcoming'
                ? 'font-normal text-tui-mute'
                : stateFor(i) === 'current'
                  ? 'font-bold text-tui-ink'
                  : 'font-medium text-tui-ink',
            ]"
          >
            {{ m.label }}
          </span>
          <span v-if="m.reachedAt" class="tui-cap shrink-0 tabular-nums">
            {{ formatTimeAgo(m.reachedAt) }}
          </span>
        </div>
        <p v-if="m.note" class="tui-body mt-1">{{ m.note }}</p>
        <div v-if="m.photos?.length" class="flex gap-2 mt-2">
          <img
            v-for="(p, pi) in m.photos"
            :key="pi"
            :src="p"
            alt=""
            loading="lazy"
            class="w-12 h-12 rounded-lg object-cover bg-tui-panel"
          />
        </div>
      </div>
    </li>
  </ol>
</template>
