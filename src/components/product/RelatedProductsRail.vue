<script setup lang="ts">
// Horizontal scroll rail of related products. Designed to be product-agnostic, accepts
// any { id, title, price, swatch, imageUrl, rating?, kind? } shape so it works for both
// Designs and MarketProducts.
import { useRouter } from 'vue-router';
import RatingStars from './RatingStars.vue';
import { formatNaira } from '@/utils/format';
import { designImageFor, marketImageFor } from '@/utils/images';

export interface RelatedItem {
  id: string;
  title: string;
  price: number;
  swatch: string;
  imageUrl?: string;
  images?: string[];
  rating?: number;
  /** Hint for image fallback seed + destination route. */
  kind?: 'design' | 'market';
}

interface Props {
  items: RelatedItem[];
  title?: string;
}
withDefaults(defineProps<Props>(), { title: 'More like this' });

const router = useRouter();

function imgFor(item: RelatedItem): string {
  return item.kind === 'design'
    ? designImageFor(item)
    : marketImageFor({ ...item, kind: 'ready-made' });
}

function open(item: RelatedItem) {
  const path = item.kind === 'design' ? `/designs/${item.id}` : `/marketplace/${item.id}`;
  void router.push(path);
}
</script>

<template>
  <section v-if="items.length" class="py-5 border-t border-cui-line">
    <div class="flex items-center justify-between px-5 mb-3">
      <h2 class="text-sm font-bold text-cui-ink">{{ title }}</h2>
    </div>
    <div class="flex gap-2.5 px-5 overflow-x-auto no-scrollbar pb-1">
      <article
        v-for="item in items"
        :key="item.id"
        class="w-[140px] shrink-0 bg-white border border-cui-line rounded-[18px] overflow-hidden cursor-pointer transition-all hover:border-cui-accent hover:-translate-y-0.5"
        @click="open(item)"
      >
        <div class="relative h-[140px] bg-cui-panel overflow-hidden">
          <img
            :src="imgFor(item)"
            :alt="item.title"
            loading="lazy"
            class="absolute inset-0 w-full h-full object-cover"
          />
          <div
            class="absolute inset-0 mix-blend-multiply opacity-30"
            :style="{ background: item.swatch }"
          />
        </div>
        <div class="px-3 py-2.5">
          <div class="text-xs font-bold text-cui-ink truncate">{{ item.title }}</div>
          <div v-if="item.rating != null" class="mt-1">
            <RatingStars :value="item.rating" size="sm" :show-value="true" />
          </div>
          <div class="text-xs font-bold text-cui-ink mt-1">
            {{ formatNaira(item.price, { compact: true }) }}
          </div>
        </div>
      </article>
    </div>
  </section>
</template>
