<script setup lang="ts">
import { ref } from 'vue';

// Swipe carousel for tailor detail pages: scroll-snap track + a position
// counter chip (bottom-left). Slides may carry a gradient tint for legacy
// swatch entries (same treatment as TailorCatalogCard previews).
export interface CarouselSlide {
  src: string;
  /** Legacy gradient swatch laid over the fallback image (multiply). */
  tint?: string;
}

interface Props {
  slides: CarouselSlide[];
  alt?: string;
  /** Aspect utility class for each slide. */
  aspect?: string;
  /** Corner utility — 'rounded-none' for full-bleed heroes. */
  rounded?: string;
}
withDefaults(defineProps<Props>(), { alt: '', aspect: 'aspect-[4/5]', rounded: 'rounded-2xl' });

const track = ref<HTMLElement | null>(null);
const active = ref(0);

function onScroll() {
  const el = track.value;
  if (!el || el.clientWidth === 0) return;
  active.value = Math.min(
    Math.round(el.scrollLeft / el.clientWidth),
    el.children.length ? el.children.length - 1 : 0,
  );
}
</script>

<template>
  <div class="relative">
    <div
      ref="track"
      :class="['flex overflow-x-auto snap-x snap-mandatory no-scrollbar', rounded]"
      @scroll.passive="onScroll"
    >
      <div
        v-for="(s, i) in slides"
        :key="i"
        :class="['w-full shrink-0 snap-center relative overflow-hidden bg-tui-panel', aspect]"
      >
        <img
          :src="s.src"
          :alt="i === 0 ? alt : ''"
          :loading="i === 0 ? 'eager' : 'lazy'"
          class="absolute inset-0 w-full h-full object-cover"
        />
        <div
          v-if="s.tint"
          class="absolute inset-0 mix-blend-multiply opacity-50"
          :style="{ background: s.tint }"
        />
      </div>
    </div>

    <span
      v-if="slides.length > 1"
      class="absolute bottom-3 left-3 text-xs leading-4 font-semibold text-white bg-tui-ink/60 backdrop-blur-sm px-2.5 py-1 rounded-full tabular-nums"
    >
      {{ active + 1 }}/{{ slides.length }}
    </span>
  </div>
</template>
