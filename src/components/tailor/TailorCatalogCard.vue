<script setup lang="ts">
import { computed } from 'vue';
import TailorListingMenu from '@/components/tailor/TailorListingMenu.vue';
import type { Catalog } from '@/types/domain';

// Mosaic listing card for the tailor's own catalogs, a 3×3 collage grid:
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
// A slot shows the tailor's own upload or nothing. It used to fall back to a
// stock photo, so a catalog with fewer than five pictures (the cover plus
// four previews) showed a stranger's outfit among the tailor's work.
const coverImage = computed(() => (isImage(swatches.value[0]) ? swatches.value[0]! : null));
function previewAt(i: number): string | null {
  return isImage(swatches.value[i]) ? swatches.value[i]! : null;
}

// Premium gate: the first square stays clear, later ones blur/fade harder.
function gateStyle(i: number): Record<string, string> {
  if (props.catalog.visibility !== 'premium' || i <= 1) return {};
  return { filter: `blur(${(i - 1) * 2}px)`, opacity: String(0.7 - (i - 2) * 0.15) };
}

// Photos the card has no room for. It shows five (the cover plus the four
// squares); the last square carries a "+N" for the rest, which the catalog
// page shows in full. The design count has its own label in the title block.
const moreCount = computed(() => Math.max(0, swatches.value.filter(isImage).length - 5));
</script>

<template>
  <article class="tui-card cursor-pointer hover:bg-tui-panel transition-colors">
    <div class="grid grid-cols-3 gap-2">
      <!-- Cover, the full first column, all three rows -->
      <div class="row-span-3 relative rounded-xl overflow-hidden bg-tui-panel">
        <img
          v-if="coverImage"
          :src="coverImage"
          :alt="catalog.name"
          loading="lazy"
          class="absolute inset-0 w-full h-full object-cover"
        />
        <!-- Legacy gradient swatch, shown on its own. -->
        <div
          v-else-if="swatches[0]"
          class="absolute inset-0"
          :style="{ background: swatches[0] }"
        />
        <!-- No cover yet: a quiet placeholder, never someone else's photo. -->
        <div v-else class="absolute inset-0 grid place-items-center text-tui-mute">
          <svg
            viewBox="0 0 24 24"
            class="w-6 h-6 fill-none stroke-current"
            stroke-width="1.5"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <rect x="3" y="3" width="18" height="18" rx="3" />
            <circle cx="8.5" cy="8.5" r="1.5" />
            <path d="M21 15l-5-5L5 21" />
          </svg>
        </div>
      </div>

      <!-- Title block, merged top row of the two right columns. The ⋯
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
          v-if="previewAt(i)"
          :src="previewAt(i)!"
          alt=""
          loading="lazy"
          class="absolute inset-0 w-full h-full object-cover"
          :style="gateStyle(i)"
          data-testid="catalog-preview"
        />
        <!-- Legacy gradient swatch. An unfilled slot stays an empty panel. -->
        <div
          v-else-if="swatches[i]"
          class="absolute inset-0"
          :style="{ background: swatches[i], ...gateStyle(i) }"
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
