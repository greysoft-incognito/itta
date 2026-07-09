<script setup lang="ts">
// Hierarchical order timeline — one component for all three order kinds
// (sew job / purchase / rental); the per-kind phase data comes from
// utils/order-phases.ts. Each phase row shows its state + step progress
// and expands into its own sub-timeline; the current (or blocked) phase
// auto-expands, others collapse but stay expandable. Replaces the flat
// MilestoneTracker vocabulary with the same visual language: cui-*
// tokens, ok/err semantics, accent for the live position.
import { computed, ref, watch } from 'vue';
import ImageViewer from '@/components/ui/ImageViewer.vue';
import { formatTimeAgo } from '@/utils/format';
import type { OrderPhase, PhaseStep } from '@/utils/order-phases';

const props = defineProps<{ phases: OrderPhase[] }>();

// ── Expand/collapse ──────────────────────────────────────────────────────
// User toggles are remembered per phase key; the live phase (current or
// blocked) auto-expands whenever it CHANGES, without clobbering manual
// toggles on other phases.
const manual = ref(new Map<string, boolean>());
const autoKey = computed(
  () => props.phases.find((p) => p.state === 'current' || p.state === 'blocked')?.key ?? null,
);
watch(
  autoKey,
  (next, prev) => {
    if (next && next !== prev) manual.value.delete(next);
  },
  { immediate: true },
);

function isOpen(p: OrderPhase): boolean {
  const m = manual.value.get(p.key);
  if (m !== undefined) return m;
  return p.key === autoKey.value;
}
function toggle(p: OrderPhase) {
  const next = new Map(manual.value);
  next.set(p.key, !isOpen(p));
  manual.value = next;
}

function progress(p: OrderPhase): string {
  const done = p.steps.filter((s) => s.state === 'done').length;
  return `${done}/${p.steps.length}`;
}

// ── Photo viewer (milestone photos attach to steps) ─────────────────────
const viewerOpen = ref(false);
const viewerImages = ref<string[]>([]);
const viewerStart = ref(0);
function openViewer(photos: string[], i: number) {
  viewerImages.value = photos;
  viewerStart.value = i;
  viewerOpen.value = true;
}

const STEP_DOT: Record<PhaseStep['state'], string> = {
  done: 'bg-cui-ok border-cui-ok',
  current: 'bg-cui-accent border-cui-accent',
  upcoming: 'bg-white border-cui-line',
  blocked: 'bg-cui-err border-cui-err',
};
</script>

<template>
  <div>
    <div
      v-for="(phase, pi) in phases"
      :key="phase.key"
      :class="['border-cui-line', pi > 0 && 'border-t']"
    >
      <!-- Phase header row -->
      <button
        type="button"
        class="w-full flex items-center gap-3 px-5 py-3 text-left hover:bg-cui-panel/60 transition-colors"
        :aria-expanded="isOpen(phase)"
        @click="toggle(phase)"
      >
        <!-- Phase state glyph -->
        <span
          :class="[
            'w-6 h-6 rounded-full grid place-items-center shrink-0 border-[1.5px]',
            phase.state === 'done' && 'bg-cui-ok border-cui-ok text-white',
            phase.state === 'current' && 'bg-cui-accent border-cui-accent text-white',
            phase.state === 'blocked' && 'bg-cui-err border-cui-err text-white',
            phase.state === 'upcoming' && 'bg-white border-cui-line text-cui-mute',
          ]"
        >
          <!-- check -->
          <svg
            v-if="phase.state === 'done'"
            viewBox="0 0 24 24"
            class="w-3.5 h-3.5 stroke-current fill-none"
            stroke-width="3"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <polyline points="20 6 9 17 4 12" />
          </svg>
          <!-- alert -->
          <svg
            v-else-if="phase.state === 'blocked'"
            viewBox="0 0 24 24"
            class="w-3.5 h-3.5 stroke-current fill-none"
            stroke-width="2.5"
            stroke-linecap="round"
          >
            <line x1="12" y1="7" x2="12" y2="13" />
            <line x1="12" y1="17" x2="12.01" y2="17" />
          </svg>
          <!-- live dot / number -->
          <span
            v-else-if="phase.state === 'current'"
            class="w-2 h-2 rounded-full bg-white animate-pulse"
          />
          <span v-else class="text-xs font-bold tabular-nums">{{ pi + 1 }}</span>
        </span>

        <span class="flex-1 min-w-0">
          <span
            :class="[
              'block text-sm font-bold truncate',
              phase.state === 'upcoming' ? 'text-cui-mute' : 'text-cui-ink',
            ]"
          >
            {{ phase.label }}
          </span>
          <span
            :class="[
              'block text-xs mt-0.5',
              phase.state === 'blocked' ? 'text-cui-err font-medium' : 'text-cui-mute',
            ]"
          >
            <template v-if="phase.state === 'blocked'">Needs attention</template>
            <template v-else-if="phase.state === 'done'">Completed</template>
            <template v-else-if="phase.state === 'current'">In progress</template>
            <template v-else>Up next</template>
            · {{ progress(phase) }}
          </span>
        </span>

        <!-- chevron -->
        <svg
          viewBox="0 0 24 24"
          :class="[
            'w-4 h-4 stroke-cui-mute fill-none shrink-0 transition-transform',
            isOpen(phase) && 'rotate-180',
          ]"
          stroke-width="2.5"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>

      <!-- Sub-timeline -->
      <div v-if="isOpen(phase)" class="pb-3">
        <div
          v-for="(step, si) in phase.steps"
          :key="step.key"
          class="relative flex gap-3 pl-[30px] pr-5"
        >
          <!-- connector rail -->
          <span
            v-if="si < phase.steps.length - 1"
            class="absolute left-[35.5px] top-4 bottom-0 w-px bg-cui-line"
            aria-hidden="true"
          />
          <!-- step dot -->
          <span
            :class="[
              'relative z-[1] mt-[5px] w-3 h-3 rounded-full border-[1.5px] shrink-0',
              STEP_DOT[step.state],
              step.state === 'current' && 'ring-4 ring-cui-accent/15',
            ]"
          />
          <div class="flex-1 min-w-0 pb-3.5">
            <div class="flex items-baseline justify-between gap-3">
              <span
                :class="[
                  'text-sm leading-5',
                  step.state === 'current' && 'font-bold text-cui-accent-deep',
                  step.state === 'blocked' && 'font-bold text-cui-err',
                  step.state === 'done' && 'font-medium text-cui-ink',
                  step.state === 'upcoming' && 'text-cui-mute',
                ]"
              >
                {{ step.label }}
              </span>
              <span v-if="step.at" class="text-xs text-cui-mute shrink-0 tabular-nums">
                {{ formatTimeAgo(step.at) }}
              </span>
            </div>
            <p
              v-if="step.note"
              :class="[
                'text-xs mt-0.5 leading-relaxed',
                step.state === 'blocked' ? 'text-cui-err' : 'text-cui-body',
              ]"
            >
              {{ step.note }}
            </p>
            <div v-if="step.photos?.length" class="flex gap-1.5 mt-2 flex-wrap">
              <button
                v-for="(p, i) in step.photos"
                :key="i"
                type="button"
                class="w-14 h-14 rounded-lg overflow-hidden cursor-zoom-in bg-cui-panel"
                aria-label="Open photo"
                @click="openViewer(step.photos!, i)"
              >
                <img :src="p" alt="" loading="lazy" class="w-full h-full object-cover" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <ImageViewer v-model="viewerOpen" :images="viewerImages" :initial-index="viewerStart" />
  </div>
</template>
