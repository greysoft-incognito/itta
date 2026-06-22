<script setup lang="ts">
// Hero block shown at the top of every non-Explore home tab. Renders a
// deep-coloured campaign banner with an overlaid headline + a filled-pill
// sub-category row directly below. Sub-pills update the active filter
// (v-model:sub) so the parent's product feed re-fetches accordingly.
//
// Visually mirrors the AliExpress category-tab pattern: bold hero image,
// big serif headline, then a row of pill-shaped category chips ("All"
// active = black filled, others = warm filled).
import { computed } from 'vue';
import { landscapeImage } from '@/utils/images';
import type { MarketKind } from '@/types/domain';

interface Props {
  /** Stable key for the active tab (used to seed the hero image). */
  tabKey: string;
  /** Headline shown over the hero. */
  title: string;
  /** Optional small caption above the headline (e.g. "Daily deals"). */
  caption?: string;
  /** Sub-category options shown as pills. Pass [] to hide the row. */
  subs?: string[];
  /** Active sub-category (or `''` for "All"). */
  modelValue: string;
  /** Optional pill tint per kind — defaults to coral/gold blend. */
  kind?: MarketKind;
}
const props = withDefaults(defineProps<Props>(), {
  caption: '',
  subs: () => [],
});
const emit = defineEmits<{ 'update:modelValue': [v: string] }>();

const heroImage = computed(() => landscapeImage(`cat-hero-${props.tabKey}`));

// Per-kind colour wash so each section has its own personality, but the
// pill row stays neutral so the active selection reads at a glance.
const overlayStyle = computed(() => {
  if (props.kind === 'fabric') {
    return 'linear-gradient(120deg, rgba(13,27,42,0.78) 10%, rgba(45,90,90,0.55) 100%)';
  }
  if (props.kind === 'accessory') {
    return 'linear-gradient(120deg, rgba(13,27,42,0.78) 10%, rgba(232,93,74,0.55) 100%)';
  }
  return 'linear-gradient(120deg, rgba(13,27,42,0.78) 10%, rgba(201,168,76,0.55) 100%)';
});

const subList = computed(() => ['', ...props.subs]);
const labelFor = (s: string) => (s === '' ? 'All' : s.charAt(0).toUpperCase() + s.slice(1));
</script>

<template>
  <section>
    <!-- Hero image with brand-wash overlay + headline. Full-bleed (no
         horizontal margin, no rounding) so it reads as a continuation of
         the sticky tab strip above. -->
    <div class="relative h-[170px] overflow-hidden">
      <img
        :src="heroImage"
        :alt="title"
        loading="lazy"
        class="absolute inset-0 w-full h-full object-cover"
      />
      <div class="absolute inset-0" :style="{ background: overlayStyle }" />
      <div class="absolute inset-0 p-4 flex flex-col justify-end text-white">
        <span
          v-if="caption"
          class="text-[10px] font-extrabold tracking-[0.22em] uppercase text-gold mb-1"
        >
          {{ caption }}
        </span>
        <h2 class="font-display text-2xl font-extrabold leading-[1.05] drop-shadow-sm">
          {{ title }}
        </h2>
      </div>
    </div>

    <!-- Filled sub-category pills. Active is solid navy/black, inactive is
         solid warm-tinted. No borders anywhere; the tonal contrast is the
         only thing differentiating selected from rest. When the tab has
         no sub-pills, render an equivalent-height spacer instead so the
         product grid always sits with the same breathing room under the
         hero, regardless of which tab is active. -->
    <nav v-if="subList.length > 1" class="mt-3 pb-1" aria-label="Sub-categories">
      <div class="flex gap-2 px-5 overflow-x-auto no-scrollbar">
        <button
          v-for="s in subList"
          :key="s || 'all'"
          type="button"
          :class="[
            'shrink-0 whitespace-nowrap px-4 py-2 rounded-full text-[12px] font-semibold transition-colors',
            modelValue === s
              ? 'bg-navy-1 text-white'
              : 'bg-warm text-ink-2 hover:bg-warm/70',
          ]"
          @click="emit('update:modelValue', s)"
        >
          {{ labelFor(s) }}
        </button>
      </div>
    </nav>
    <div v-else class="h-4" aria-hidden="true" />
  </section>
</template>
