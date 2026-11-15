<script setup lang="ts">
// Marketplace Style Day banner. Shows every style of every event that is
// live right now as a swipeable carousel (one StyleDaySlide per style), with
// position dots and a gentle auto-advance. Renders nothing when no event is
// live, so the marketplace looks exactly as before outside an event.
//
// Data: styleEventsApi.live() (stubbed until BACKEND_TODO §8.ah). Re-fetched
// each time the page comes back into view, because the marketplace is kept
// alive and an event can start, end or gain tailors while it sits cached.
import { computed, onActivated, onBeforeUnmount, onDeactivated, onMounted, ref } from 'vue';
import StyleDaySlide from '@/components/domain/StyleDaySlide.vue';
import { styleEventsApi } from '@/services/api/style-events';
import { useNow } from '@/composables/useNow';
import type { StyleEvent, StyleEventStyle } from '@/types/style-event';

const AUTO_ADVANCE_MS = 5000;

const events = ref<StyleEvent[]>([]);
const now = useNow();

async function refresh() {
  try {
    events.value = await styleEventsApi.live();
  } catch {
    events.value = [];
  }
}

// One slide per style. An event that passes its end time while the page is
// open drops out on the next tick, without waiting for a refetch.
const slides = computed<{ event: StyleEvent; style: StyleEventStyle }[]>(() =>
  events.value
    .filter((e) => new Date(e.endsAt).getTime() > now.value)
    .flatMap((event) => event.styles.map((style) => ({ event, style }))),
);

// ── Carousel ──
const track = ref<HTMLElement | null>(null);
const index = ref(0);
let autoTimer = 0;
let resumeTimer = 0;

function onScroll() {
  const el = track.value;
  if (!el || !el.clientWidth) return;
  index.value = Math.round(el.scrollLeft / el.clientWidth);
}

function goTo(i: number) {
  const el = track.value;
  if (!el) return;
  el.scrollTo({ left: i * el.clientWidth, behavior: 'smooth' });
}

function startAuto() {
  stopAuto();
  autoTimer = window.setInterval(() => {
    if (slides.value.length < 2) return;
    goTo((index.value + 1) % slides.value.length);
  }, AUTO_ADVANCE_MS);
}
function stopAuto() {
  if (autoTimer) window.clearInterval(autoTimer);
  if (resumeTimer) window.clearTimeout(resumeTimer);
  autoTimer = 0;
  resumeTimer = 0;
}
// A touch hands control to the user; auto-advance resumes after a pause.
function pauseAuto() {
  stopAuto();
  resumeTimer = window.setTimeout(startAuto, AUTO_ADVANCE_MS * 2);
}

onMounted(() => {
  void refresh();
  startAuto();
});
onActivated(() => {
  void refresh();
  startAuto();
});
onDeactivated(stopAuto);
onBeforeUnmount(stopAuto);
</script>

<template>
  <section v-if="slides.length" class="relative" aria-label="Style Day event">
    <div
      ref="track"
      class="flex overflow-x-auto snap-x snap-mandatory no-scrollbar"
      @scroll.passive="onScroll"
      @touchstart.passive="pauseAuto"
      @pointerdown="pauseAuto"
    >
      <StyleDaySlide
        v-for="s in slides"
        :key="`${s.event.id}-${s.style.id}`"
        :event="s.event"
        :item="s.style"
        :now="now"
        class="shrink-0 w-full snap-center"
      />
    </div>

    <!-- Position dots, only when there is more than one style. -->
    <div
      v-if="slides.length > 1"
      class="absolute left-0 right-0 bottom-1.5 flex justify-center gap-1 pointer-events-none"
    >
      <span
        v-for="(s, i) in slides"
        :key="`dot-${s.style.id}`"
        :class="[
          'h-1 rounded-full transition-all duration-300',
          i === index ? 'w-4 bg-white' : 'w-1 bg-white/45',
        ]"
      />
    </div>
  </section>
</template>
