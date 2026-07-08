<script setup lang="ts">
import { computed } from 'vue';
import { designImage } from '@/utils/images';
import TailorListingMenu from '@/components/tailor/TailorListingMenu.vue';
import type { Catalog } from '@/types/domain';

// Mosaic listing card for the tailor's own catalogs — a 3×3 collage grid:
// the cover fills the first column full-height, the title block spans the
// two right columns of the top row, and four square previews fill the
// remaining 2×2. Premium catalogs keep the honest blur/fade gate on the
// later previews (it communicates gated content without hiding the card).
// The ⋯ menu carries the management actions; tapping the card itself is
// the read path (catalog detail).
interface Props {
  catalog: Catalog;
  /** Renders the menu's Unarchive state (archived section of the list). */
  archived?: boolean;
}
const props = withDefaults(defineProps<Props>(), { archived: false });

defineEmits<{ edit: []; archive: []; unarchive: []; delete: [] }>();

// previewSwatches may be uploaded image URLs (the cover + previews the
// tailor set) or legacy gradient CSS strings; only the former are images.
function isImage(value: string | undefined): boolean {
  return !!value && /^https?:|^\/|^data:/.test(value);
}
const swatches = computed(() => props.catalog.previewSwatches ?? []);
const coverImage = computed(() =>
  isImage(swatches.value[0]) ? swatches.value[0]! : designImage(`cover-${props.catalog.id}`),
);
function previewAt(i: number): string {
  return isImage(swatches.value[i])
    ? swatches.value[i]!
    : designImage(`cat-${props.catalog.id}-${i}`);
}

// Premium gate: the first square stays clear, later ones blur/fade harder.
function gateStyle(i: number): Record<string, string> {
  if (props.catalog.visibility !== 'premium' || i <= 1) return {};
  return { filter: `blur(${(i - 1) * 2}px)`, opacity: String(0.7 - (i - 2) * 0.15) };
}

// Designs beyond the four visible squares (the cover is the catalog's
// face, not a countable preview).
const moreCount = computed(() => Math.max(0, props.catalog.designCount - 4));
</script>

<template>
  <article class="tui-card cursor-pointer hover:bg-tui-panel transition-colors">
    <div class="grid grid-cols-3 gap-2">
      <!-- Cover — the full first column, all three rows -->
      <div class="row-span-3 relative rounded-xl overflow-hidden bg-tui-panel">
        <img
          :src="coverImage"
          :alt="catalog.name"
          loading="lazy"
          class="absolute inset-0 w-full h-full object-cover"
        />
        <div
          v-if="swatches[0] && !isImage(swatches[0])"
          class="absolute inset-0 mix-blend-multiply opacity-60"
          :style="{ background: swatches[0] }"
        />
      </div>

      <!-- Title block — merged top row of the two right columns. The ⋯
           button optically centers on the TITLE LINE (not the two-line
           block): items-start + a -6px pull so the 32px button's midpoint
           meets the 20px title line's midpoint. -->
      <div class="col-span-2 min-w-0 flex items-start gap-1">
        <div class="min-w-0 flex-1">
          <div class="text-sm leading-5 font-semibold text-tui-ink truncate">
            {{ catalog.name }}
          </div>
          <div class="flex items-center gap-2 mt-1">
            <span
              :class="[
                'tui-chip',
                catalog.visibility === 'premium' ? 'tui-chip-accent' : 'tui-chip-neutral',
              ]"
            >
              {{ catalog.visibility === 'premium' ? 'Premium' : 'Public' }}
            </span>
            <span class="tui-cap tabular-nums">
              {{ catalog.designCount }} design{{ catalog.designCount === 1 ? '' : 's' }}
            </span>
          </div>
        </div>
        <TailorListingMenu
          class="shrink-0 -mt-1.5"
          :archived="archived"
          @edit="$emit('edit')"
          @archive="$emit('archive')"
          @unarchive="$emit('unarchive')"
          @delete="$emit('delete')"
        />
      </div>

      <!-- 2×2 square previews -->
      <div
        v-for="i in 4"
        :key="i"
        class="aspect-square relative rounded-lg overflow-hidden bg-tui-panel"
      >
        <img
          :src="previewAt(i)"
          alt=""
          loading="lazy"
          class="absolute inset-0 w-full h-full object-cover"
          :style="gateStyle(i)"
        />
        <div
          v-if="swatches[i] && !isImage(swatches[i])"
          class="absolute inset-0 mix-blend-multiply opacity-50"
          :style="{ background: swatches[i] }"
        />
        <!-- Overflow count on the last square -->
        <div
          v-if="i === 4 && moreCount"
          class="absolute inset-0 grid place-items-center bg-tui-ink/45"
        >
          <span class="text-sm leading-5 font-bold text-white tabular-nums">+{{ moreCount }}</span>
        </div>
      </div>
    </div>
  </article>
</template>
