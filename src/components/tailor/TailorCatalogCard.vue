<script setup lang="ts">
import { computed } from 'vue';
import { designImage } from '@/utils/images';
import type { Catalog } from '@/types/domain';

// Tui listing card for the tailor's own catalogs. Keeps the premium
// blur/fade preview treatment (it honestly communicates gated content)
// but drops the client chrome for tui-card + semantic chips.
interface Props {
  catalog: Catalog;
}
const props = defineProps<Props>();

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
</script>

<template>
  <article class="tui-card cursor-pointer hover:bg-tui-panel transition-colors">
    <header class="flex items-center gap-3">
      <div class="w-14 h-14 rounded-xl relative overflow-hidden shrink-0 bg-tui-panel">
        <img
          :src="coverImage"
          :alt="catalog.name"
          loading="lazy"
          class="absolute inset-0 w-full h-full object-cover"
        />
        <div
          v-if="!isImage(swatches[0])"
          class="absolute inset-0 mix-blend-multiply opacity-60"
          :style="{ background: swatches[0] || 'var(--tui-panel)' }"
        />
      </div>
      <div class="min-w-0 flex-1">
        <div class="text-sm leading-5 font-semibold text-tui-ink truncate">
          {{ catalog.name }}
        </div>
        <div class="tui-cap tabular-nums">
          {{ catalog.designCount }} design{{ catalog.designCount === 1 ? '' : 's' }}
        </div>
      </div>
      <span
        :class="[
          'tui-chip shrink-0',
          catalog.visibility === 'premium' ? 'tui-chip-accent' : 'tui-chip-neutral',
        ]"
      >
        {{ catalog.visibility === 'premium' ? 'Premium' : 'Public' }}
      </span>
    </header>
    <div class="flex gap-2 mt-3">
      <div
        v-for="(swatch, i) in swatches.slice(0, 3)"
        :key="i"
        class="flex-1 h-16 rounded-lg relative overflow-hidden bg-tui-panel"
        :style="{
          opacity: catalog.visibility === 'premium' && i > 0 ? (i === 1 ? 0.5 : 0.3) : 1,
        }"
      >
        <img
          :src="previewAt(i)"
          alt=""
          loading="lazy"
          class="absolute inset-0 w-full h-full object-cover"
          :style="{
            filter: catalog.visibility === 'premium' && i > 0 ? `blur(${i * 2}px)` : 'none',
          }"
        />
        <div
          v-if="!isImage(swatch)"
          class="absolute inset-0 mix-blend-multiply opacity-50"
          :style="{ background: swatch }"
        />
      </div>
    </div>
  </article>
</template>
