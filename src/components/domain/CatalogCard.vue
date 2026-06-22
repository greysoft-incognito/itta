<script setup lang="ts">
import { computed } from 'vue';
import AppBadge from '@/components/ui/AppBadge.vue';
import { designImage } from '@/utils/images';
import type { Catalog } from '@/types/domain';

interface Props {
  catalog: Catalog;
}
const props = defineProps<Props>();

// previewSwatches may be uploaded image URLs (the cover + previews the creator set)
// or legacy gradient CSS strings; only the former are real images.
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
  <article
    class="bg-white border-b border-line/50 px-5 py-3.5 cursor-pointer transition-colors hover:bg-warm/40"
  >
    <header class="flex items-center gap-3 mb-2.5">
      <div class="w-14 h-14 rounded-[14px] relative overflow-hidden flex-shrink-0 bg-warm">
        <img
          :src="coverImage"
          :alt="catalog.name"
          loading="lazy"
          class="absolute inset-0 w-full h-full object-cover"
        />
        <div
          v-if="!isImage(catalog.previewSwatches[0])"
          class="absolute inset-0 mix-blend-multiply opacity-60"
          :style="{
            background: catalog.previewSwatches[0] || 'linear-gradient(135deg,#E8DCC8,#D4C4A8)',
          }"
        />
      </div>
      <div class="min-w-0 flex-1">
        <div class="text-sm font-extrabold text-ink-1 truncate">{{ catalog.name }}</div>
        <div class="text-[10px] text-ink-3 mt-0.5">
          {{ catalog.designCount }} design{{ catalog.designCount === 1 ? '' : 's' }} ·
          {{ catalog.visibility === 'public' ? 'Public' : 'Premium' }}
        </div>
      </div>
      <AppBadge
        :tone="catalog.visibility === 'public' ? 'teal' : 'gold'"
        :filled="false"
        class="!text-[8.5px]"
      >
        {{ catalog.visibility.toUpperCase() }}
      </AppBadge>
    </header>
    <div class="flex gap-1.5">
      <div
        v-for="(swatch, i) in catalog.previewSwatches.slice(0, 3)"
        :key="i"
        class="flex-1 h-[60px] rounded-[10px] relative overflow-hidden bg-warm"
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
