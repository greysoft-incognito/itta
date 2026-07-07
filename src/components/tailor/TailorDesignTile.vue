<script setup lang="ts">
import { computed } from 'vue';
import { designImage } from '@/utils/images';
import { formatNaira } from '@/utils/format';
import type { Design } from '@/types/domain';

// Grid tile for the tailor's own designs — image-led (the work sells
// itself), title + price below, premium flag in the caption row (never
// over the imagery). Deliberately action-free: tapping the tile is the
// read path (design detail), and ALL management actions (edit / archive /
// delete) live in the detail page's ⋯ menu.
interface Props {
  design: Design;
}
const props = defineProps<Props>();

const src = computed(
  () =>
    props.design.imageUrl || props.design.images?.[0] || designImage(`design-${props.design.id}`),
);
</script>

<template>
  <figure class="cursor-pointer group">
    <div class="relative aspect-[4/5] rounded-2xl overflow-hidden bg-tui-panel">
      <img
        :src="src"
        :alt="design.title"
        loading="lazy"
        class="absolute inset-0 w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
      />
    </div>
    <figcaption class="mt-2">
      <div class="text-sm leading-5 font-semibold text-tui-ink truncate">{{ design.title }}</div>
      <div class="flex items-center justify-between gap-2">
        <span class="tui-cap tabular-nums">{{ formatNaira(design.price) }}</span>
        <span v-if="design.isPremium" class="tui-chip tui-chip-accent shrink-0">Premium</span>
      </div>
    </figcaption>
  </figure>
</template>
