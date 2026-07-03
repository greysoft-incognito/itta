<script setup lang="ts">
import { computed, ref } from 'vue';
import ImageViewer from '@/components/ui/ImageViewer.vue';
import type { Milestone, MilestoneStage } from '@/types/domain';

interface Props {
  milestones: Milestone[];
  currentStage: MilestoneStage;
  compact?: boolean;
}
const props = withDefaults(defineProps<Props>(), { compact: false });

const stages = computed(() => {
  const order: MilestoneStage[] = [
    'request-accepted',
    'fabric-received',
    'cutting-started',
    'sewing-in-progress',
    'delivered',
    'review-rating',
  ];
  const reachedSet = new Set(props.milestones.filter((m) => m.reachedAt).map((m) => m.stage));
  const currentIndex = order.indexOf(props.currentStage);
  return order.map((stage, i) => {
    const m = props.milestones.find((x) => x.stage === stage);
    return {
      stage,
      label: m?.label ?? defaultLabel(stage),
      done: reachedSet.has(stage),
      current: i === currentIndex,
      pending: i > currentIndex && !reachedSet.has(stage),
      reachedAt: m?.reachedAt,
      note: m?.note,
      photos: m?.photos,
    };
  });
});

const viewerOpen = ref(false);
const viewerImages = ref<string[]>([]);
const viewerStart = ref(0);

function openViewer(photos: string[], index: number) {
  viewerImages.value = photos;
  viewerStart.value = index;
  viewerOpen.value = true;
}

function defaultLabel(stage: MilestoneStage): string {
  switch (stage) {
    case 'request-accepted':
      return 'Accepted';
    case 'fabric-received':
      return 'Fabric';
    case 'cutting-started':
      return 'Cutting';
    case 'sewing-in-progress':
      return 'Sewing';
    case 'delivered':
      return 'Delivered';
    case 'review-rating':
      return 'Review';
  }
}
</script>

<template>
  <!-- Compact (horizontal dots+lines, used on OrderCard) -->
  <div v-if="compact" class="flex items-center">
    <div v-for="(s, i) in stages" :key="s.stage" class="flex-1 text-center relative">
      <div
        :class="[
          'w-2.5 h-2.5 rounded-full mx-auto mb-1 relative z-10',
          s.done && 'bg-cui-ok',
          s.current && 'bg-cui-accent shadow-[0_0_0_4px_rgba(79,70,229,0.2)]',
          !s.done && !s.current && 'bg-cui-line',
        ]"
      />
      <div
        v-if="i < stages.length - 1"
        :class="[
          'absolute top-[4px] left-1/2 right-[-50%] h-0.5 z-0',
          s.done ? 'bg-cui-ok' : 'bg-cui-line',
        ]"
      />
      <div class="text-[10px] leading-4 text-cui-mute font-medium">{{ s.label }}</div>
    </div>
  </div>

  <!-- Detailed (vertical timeline) -->
  <ol v-else class="relative">
    <li v-for="(s, i) in stages" :key="s.stage" class="relative pl-10 pb-6 last:pb-0">
      <span
        v-if="i < stages.length - 1"
        :class="['absolute left-[15px] top-7 bottom-0 w-px', s.done ? 'bg-cui-ok' : 'bg-cui-line']"
      />
      <span
        :class="[
          'absolute left-0 top-1 w-8 h-8 rounded-full grid place-items-center text-white text-xs font-bold',
          s.done && 'bg-cui-ok',
          s.current && 'bg-cui-accent text-white shadow-[0_0_0_6px_rgba(79,70,229,0.18)]',
          !s.done && !s.current && 'bg-cui-line text-cui-mute',
        ]"
      >
        <svg
          v-if="s.done"
          viewBox="0 0 24 24"
          class="w-4 h-4 stroke-white fill-none"
          stroke-width="3"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <polyline points="20 6 9 17 4 12" />
        </svg>
        <template v-else>{{ i + 1 }}</template>
      </span>
      <div class="font-bold text-sm" :class="s.pending ? 'text-cui-mute' : 'text-cui-ink'">
        {{ s.label }}
      </div>
      <div v-if="s.reachedAt" class="text-xs text-cui-mute mt-0.5">
        {{
          new Date(s.reachedAt).toLocaleDateString('en-NG', {
            month: 'short',
            day: 'numeric',
            hour: 'numeric',
            minute: '2-digit',
          })
        }}
      </div>
      <p v-if="s.note" class="text-xs text-cui-body mt-1.5 leading-relaxed">{{ s.note }}</p>
      <div v-if="s.photos?.length" class="flex gap-1.5 mt-2">
        <button
          v-for="(p, pi) in s.photos"
          :key="pi"
          type="button"
          class="w-14 h-14 rounded-lg bg-cui-panel overflow-hidden cursor-zoom-in"
          aria-label="Open photo"
          @click="openViewer(s.photos!, pi)"
        >
          <img :src="p" alt="" loading="lazy" class="w-full h-full object-cover" />
        </button>
      </div>
    </li>
  </ol>
  <ImageViewer v-model="viewerOpen" :images="viewerImages" :initial-index="viewerStart" />
</template>
