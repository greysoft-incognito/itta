<script setup lang="ts">
// Hero block shown at the top of every non-Explore home tab. Renders a
// deep-coloured campaign banner with an overlaid headline + a filled-pill
// sub-category row directly below. Sub-pills update the active filter
// (v-model:sub) so the parent's product feed re-fetches accordingly.
//
// Visually mirrors the AliExpress category-tab pattern: bold hero image,
// big serif headline, then a row of pill-shaped category chips ("All"
// active = ink filled, others = panel filled).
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
  /** Optional overlay tint per kind. */
  kind?: MarketKind | null;
}
const props = withDefaults(defineProps<Props>(), {
  caption: '',
  subs: () => [],
  kind: null,
});
const emit = defineEmits<{ 'update:modelValue': [v: string] }>();

const heroImage = computed(() => landscapeImage(`cat-hero-${props.tabKey}`));

// One ink→indigo brand wash for every kind, the per-kind colour variety
// was retired with the itta reskin (palette-only). The kind branches stay
// so a per-kind depth tweak remains a one-line change.
const overlayStyle = computed(() => {
  if (props.kind === 'fabric') {
    return 'linear-gradient(120deg, rgba(15,23,42,0.78) 10%, rgba(55,48,163,0.5) 100%)';
  }
  if (props.kind === 'accessory') {
    return 'linear-gradient(120deg, rgba(15,23,42,0.78) 10%, rgba(55,48,163,0.5) 100%)';
  }
  return 'linear-gradient(120deg, rgba(15,23,42,0.78) 10%, rgba(79,70,229,0.5) 100%)';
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
          class="text-xs font-medium tracking-[0.22em] uppercase text-white/80 mb-1"
        >
          {{ caption }}
        </span>
        <h2 class="font-display text-2xl font-bold leading-[1.05] drop-shadow-sm">
          {{ title }}
        </h2>
      </div>
    </div>

    <!-- Filled sub-category pills. Active is solid ink, inactive is
         solid panel-tinted. No borders anywhere; the tonal contrast is the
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
            'shrink-0 whitespace-nowrap px-4 py-2 rounded-full text-xs font-semibold transition-colors',
            modelValue === s
              ? 'bg-cui-ink text-white'
              : 'bg-cui-panel text-cui-body hover:bg-cui-line/60',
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
