<script setup lang="ts">
// Home hero carousel — swipeable, clickable, no arrows.
// Native CSS scroll-snap for swipe; auto-rotates every ~5s, pauses on touch.
import { onMounted, onUnmounted, ref, watch } from 'vue';
import { RouterLink } from 'vue-router';
import { landscapeImage } from '@/utils/images';
import type { HeroSlide } from '@/data/mock';

interface Props {
  slides: HeroSlide[];
  intervalMs?: number;
  heightClass?: string;
}
const props = withDefaults(defineProps<Props>(), {
  intervalMs: 5000,
  heightClass: 'h-[200px]',
});

const idx = ref(0);
const scroller = ref<HTMLElement | null>(null);
let timer = 0;

function jumpTo(i: number) {
  const el = scroller.value;
  if (!el) return;
  el.scrollTo({ left: el.clientWidth * i, behavior: 'smooth' });
}
function tick() {
  if (props.slides.length <= 1) return;
  const next = (idx.value + 1) % props.slides.length;
  jumpTo(next);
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
  idx.value = Math.round(el.scrollLeft / w);
}

onMounted(start);
onUnmounted(stop);
watch(() => props.slides.length, start);

const tagToneClass: Record<HeroSlide['tagTone'], string> = {
  gold: 'bg-gold/90 text-navy-1',
  coral: 'bg-coral/90 text-white',
  teal: 'bg-teal/90 text-white',
};
</script>

<template>
  <div :class="['relative mx-5 rounded-[22px] overflow-hidden bg-warm', heightClass]">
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
        v-for="slide in slides"
        :key="slide.id"
        :to="slide.href"
        class="relative shrink-0 w-full h-full snap-start snap-always block"
      >
        <img
          :src="landscapeImage(`hero-${slide.id}`)"
          alt=""
          loading="lazy"
          class="absolute inset-0 w-full h-full object-cover"
        />
        <div
          class="absolute inset-0 mix-blend-multiply opacity-50"
          :style="{ background: slide.bg }"
        />
        <div
          class="absolute inset-0 flex flex-col justify-end px-5 pb-5 text-white"
          style="background: linear-gradient(transparent 20%, rgba(13, 27, 42, 0.85))"
        >
          <span
            :class="[
              tagToneClass[slide.tagTone],
              'text-[9px] font-extrabold px-2.5 py-1 rounded-md tracking-wider w-fit mb-2',
            ]"
          >
            {{ slide.tag }}
          </span>
          <div
            class="font-display text-xl font-extrabold leading-tight mb-1"
            style="text-shadow: 0 2px 12px rgba(0, 0, 0, 0.3)"
            v-html="slide.title"
          />
          <div class="text-[11px] text-white/80 font-medium">{{ slide.sub }}</div>
        </div>
      </RouterLink>
    </div>

    <!-- Indicator dots -->
    <div
      v-if="slides.length > 1"
      class="absolute bottom-2.5 right-4 flex gap-1.5 z-10"
    >
      <button
        v-for="(_, i) in slides"
        :key="i"
        type="button"
        :class="[
          'h-1.5 rounded-full transition-all duration-300',
          i === idx ? 'w-4 bg-gold' : 'w-1.5 bg-white/40',
        ]"
        :aria-label="`Slide ${i + 1}`"
        @click.stop.prevent="jumpTo(i)"
      />
    </div>
  </div>
</template>
