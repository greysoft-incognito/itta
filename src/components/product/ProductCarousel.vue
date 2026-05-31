<script setup lang="ts">
// Native scroll-snap swipeable image carousel for product detail pages.
// No overlay text — details live BELOW the carousel. Dot indicators update from
// scroll position; tapping a dot scrolls smoothly to that slide.
import { computed, onMounted, ref, watch } from 'vue';

interface Props {
  images: string[];
  swatch?: string;
  /** Used as alt text + a unique anchor for the scroll container. */
  alt?: string;
  /** Aspect ratio. 'square' = 1:1 (default — e-commerce convention). 'portrait' = 3:4. */
  ratio?: 'square' | 'portrait';
}
const props = withDefaults(defineProps<Props>(), { swatch: '', alt: '', ratio: 'square' });

const slides = computed(() => (props.images.length ? props.images : ['']));
const idx = ref(0);
const scroller = ref<HTMLElement | null>(null);

function jumpTo(i: number) {
  const el = scroller.value;
  if (!el) return;
  const w = el.clientWidth;
  el.scrollTo({ left: w * i, behavior: 'smooth' });
}

function onScroll() {
  const el = scroller.value;
  if (!el) return;
  const w = el.clientWidth;
  if (!w) return;
  idx.value = Math.round(el.scrollLeft / w);
}

onMounted(() => {
  // Reset to first slide when mounted (in case the browser restored scroll).
  if (scroller.value) scroller.value.scrollLeft = 0;
});

// When images list length changes (e.g. variant swap), reset to slide 0.
watch(
  () => props.images.length,
  () => {
    idx.value = 0;
    if (scroller.value) scroller.value.scrollLeft = 0;
  },
);
</script>

<template>
  <section
    :class="['relative w-full bg-warm overflow-hidden', ratio === 'portrait' ? 'aspect-[3/4]' : 'aspect-square']"
  >
    <div
      ref="scroller"
      class="absolute inset-0 flex overflow-x-auto snap-x snap-mandatory no-scrollbar"
      @scroll.passive="onScroll"
    >
      <div
        v-for="(src, i) in slides"
        :key="i"
        class="relative shrink-0 w-full h-full snap-start snap-always"
      >
        <img
          v-if="src"
          :src="src"
          :alt="alt"
          loading="lazy"
          class="absolute inset-0 w-full h-full object-cover"
        />
        <!-- Subtle swatch wash to harmonize multiple picsum images with brand colours. -->
        <div
          v-if="swatch"
          class="absolute inset-0 mix-blend-multiply opacity-20"
          :style="{ background: swatch }"
        />
      </div>
    </div>

    <!-- Indicator dots -->
    <div
      v-if="slides.length > 1"
      class="absolute bottom-3 left-0 right-0 flex justify-center gap-1.5 z-10"
    >
      <button
        v-for="(_, i) in slides"
        :key="i"
        type="button"
        :class="[
          'h-1.5 rounded-full transition-all duration-300',
          i === idx ? 'w-5 bg-navy-1' : 'w-1.5 bg-white/80 border border-navy-1/20',
        ]"
        :aria-label="`Show image ${i + 1}`"
        @click="jumpTo(i)"
      />
    </div>

    <!-- Index pill (e.g. 2/4) — top-right -->
    <div
      v-if="slides.length > 1"
      class="absolute top-3 right-3 bg-navy-1/65 backdrop-blur text-white text-[10px] font-extrabold px-2 py-1 rounded-full tabular-nums z-10"
    >
      {{ idx + 1 }}/{{ slides.length }}
    </div>
  </section>
</template>
