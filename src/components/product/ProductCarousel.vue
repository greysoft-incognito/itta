<script setup lang="ts">
// Native scroll-snap swipeable image carousel for product detail pages.
// Indicator: "Item n / N" pill at bottom-left. Parent can drop an action
// (e.g. wishlist heart) into the bottom-right via the #bottomRight slot.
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

    <!-- Bottom-left: "Item n / N" count pill (only when multiple images).
         Semi-transparent so the image shows through. -->
    <div
      v-if="slides.length > 1"
      class="absolute bottom-3 left-3 z-10 bg-white/40 backdrop-blur-md rounded-full px-3 py-1 text-[11px] font-bold text-navy-1 tabular-nums"
    >
      Item {{ idx + 1 }} / {{ slides.length }}
    </div>

    <!-- Bottom-right: parent-provided action (e.g. wishlist heart). -->
    <div class="absolute bottom-3 right-3 z-10">
      <slot name="bottomRight" />
    </div>
  </section>
</template>
