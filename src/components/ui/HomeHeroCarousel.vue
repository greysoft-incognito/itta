<script setup lang="ts">
// Home hero carousel, swipeable, clickable, no arrows.
// Native CSS scroll-snap for swipe; auto-rotates every ~5s, pauses on touch.
//
// Seamless looping: we render an extra clone of the FIRST slide appended at
// the end of the strip. The auto-rotate advances forward through every slot
// including the clone (which looks identical to slide 0). Once the scroll
// settles on the clone, we instantly teleport scrollLeft back to 0 with no
// animation, the eye sees a continuous forward sweep, never a long
// backwards rewind from "last → first".
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { RouterLink } from 'vue-router';
import { landscapeImage } from '@/utils/images';
import type { HeroSlide } from '@/data/landing-content';

interface Props {
  slides: HeroSlide[];
  intervalMs?: number;
  /**
   * Tailwind class that drives the carousel's aspect ratio. Defaults to
   * `aspect-[2/1]` so banner artwork can be designed at a single canvas
   * (e.g. 1170 × 585 at 3x retina) and fit edge-to-edge on every screen
   * size without `object-cover` cropping differently per device.
   */
  aspectClass?: string;
}
const props = withDefaults(defineProps<Props>(), {
  intervalMs: 5000,
  aspectClass: 'aspect-[2/1]',
});

// idx tracks the current scroll position, including the clone slot at
// the end (so idx can reach props.slides.length, the index of the clone).
const idx = ref(0);
// Index against the real slide list (clone counted as the first slide).
// Used for the indicator dots so the clone never lights a dot of its own.
const realIdx = computed(() => (props.slides.length > 0 ? idx.value % props.slides.length : 0));
// Rendered list = real slides + a clone of slide 0 (only when looping
// matters, i.e. more than one slide).
const displaySlides = computed(() => {
  if (props.slides.length <= 1) return props.slides;
  return [...props.slides, props.slides[0]!];
});

const scroller = ref<HTMLElement | null>(null);
let timer = 0;
let loopResetTimer = 0;

function jumpTo(i: number, smooth = true) {
  const el = scroller.value;
  if (!el) return;
  if (smooth) {
    el.scrollTo({ left: el.clientWidth * i, behavior: 'smooth' });
  } else {
    // Setting scrollLeft directly skips animation reliably across
    // browsers (more compatible than behavior: 'instant').
    el.scrollLeft = el.clientWidth * i;
  }
}
function tick() {
  if (props.slides.length <= 1) return;
  // Advance forward. If next would land past the clone, we wrap by
  // teleporting in onScroll once the clone is settled, auto-tick
  // never skips a real slide.
  const next = idx.value + 1;
  if (next > props.slides.length) {
    jumpTo(0, false);
    return;
  }
  jumpTo(next, true);
}
function start() {
  stop();
  if (props.slides.length > 1) timer = window.setInterval(tick, props.intervalMs);
}
function stop() {
  if (timer) {
    window.clearInterval(timer);
    timer = 0;
  }
}
function onScroll() {
  const el = scroller.value;
  if (!el) return;
  const w = el.clientWidth;
  if (!w) return;
  const newIdx = Math.round(el.scrollLeft / w);
  idx.value = newIdx;

  // Once the user (or auto-tick) lands on the clone, visually identical
  // to slide 0, wait for the smooth scroll to settle, then teleport
  // back to the real position 0 with no animation.
  if (newIdx === props.slides.length && props.slides.length > 1) {
    if (loopResetTimer) window.clearTimeout(loopResetTimer);
    loopResetTimer = window.setTimeout(() => {
      const settled = scroller.value;
      if (!settled) return;
      const slotW = settled.clientWidth;
      if (slotW && Math.round(settled.scrollLeft / slotW) === props.slides.length) {
        settled.scrollLeft = 0;
        idx.value = 0;
      }
    }, 500);
  }
}

onMounted(start);
onUnmounted(() => {
  stop();
  if (loopResetTimer) window.clearTimeout(loopResetTimer);
});
watch(() => props.slides.length, start);

// Tone names are the caller-facing API (unchanged); the paint maps to the
// itta system, editorial tags, so no status colors: accent / ink / white.
const tagToneClass: Record<HeroSlide['tagTone'], string> = {
  gold: 'bg-cui-accent/90 text-white',
  coral: 'bg-cui-ink/85 text-white',
  teal: 'bg-white/90 text-cui-ink',
};
</script>

<template>
  <div :class="['relative overflow-hidden bg-cui-panel w-full', aspectClass]">
    <div
      ref="scroller"
      class="absolute inset-0 flex overflow-x-auto snap-x snap-mandatory no-scrollbar"
      @scroll.passive="onScroll"
      @pointerdown="stop"
      @pointerup="start"
      @pointercancel="start"
      @pointerleave="start"
    >
      <RouterLink
        v-for="(slide, i) in displaySlides"
        :key="`${slide.id}-${i}`"
        :to="slide.href"
        class="relative shrink-0 w-full h-full snap-start snap-always block"
        :aria-hidden="i === slides.length ? true : undefined"
        :aria-label="slide.tag + ': ' + slide.title"
      >
        <!-- Image. When the slide carries a pre-designed `imageUrl`, render
             that banner edge-to-edge. Otherwise fall back to the
             deterministic landscape image + colour wash + text. -->
        <img
          :src="slide.imageUrl ?? landscapeImage(`hero-${slide.id}`)"
          alt=""
          loading="lazy"
          class="absolute inset-0 w-full h-full object-cover"
        />

        <template v-if="!slide.imageUrl">
          <div
            class="absolute inset-0 mix-blend-multiply opacity-50"
            :style="{ background: slide.bg }"
          />
          <div
            class="absolute inset-0 flex flex-col justify-end px-5 pb-5 text-white bg-gradient-to-b from-transparent from-[20%] to-cui-ink/85"
          >
            <span
              :class="[
                tagToneClass[slide.tagTone],
                'text-xs font-semibold px-2.5 py-1 rounded-md tracking-wide w-fit mb-2',
              ]"
            >
              {{ slide.tag }}
            </span>
            <div
              class="font-display text-xl font-bold leading-tight mb-1 whitespace-pre-line"
              style="text-shadow: 0 2px 12px rgba(0, 0, 0, 0.3)"
            >
              {{ slide.title }}
            </div>
            <div class="text-xs text-white/80 font-medium">{{ slide.sub }}</div>
          </div>
        </template>
      </RouterLink>
    </div>

    <!-- Indicator dots, one per real slide; the clone slot doesn't get
         its own dot, and lights the first dot via realIdx. -->
    <div v-if="slides.length > 1" class="absolute bottom-2.5 right-4 flex gap-1.5 z-10">
      <button
        v-for="(_, i) in slides"
        :key="i"
        type="button"
        :class="[
          'h-1.5 rounded-full transition-all duration-300',
          i === realIdx ? 'w-4 bg-white' : 'w-1.5 bg-white/40',
        ]"
        :aria-label="`Slide ${i + 1}`"
        @click.stop.prevent="jumpTo(i)"
      />
    </div>
  </div>
</template>
