<script setup lang="ts">
// "Pick up where you left off" — the user's recent design views, rendered
// as a compact horizontal rail. Hidden entirely when the local history is
// empty (i.e. for a brand-new account), so first-visit users never see a
// section that looks broken.
//
// Card body matches the existing FabricMiniCard's footprint (image-led
// square, two short text lines) so the rail visually rhymes with the
// "Fresh fabrics" rail above it. Tap a card → design detail page.

import { computed } from 'vue';
import { useRouter, RouterLink } from 'vue-router';
import { storeToRefs } from 'pinia';
import { useRecentDesignsStore } from '@/stores/recent-designs';
import { formatNaira } from '@/utils/format';
import IconX from '@/components/icons/IconX.vue';

const router = useRouter();
const store = useRecentDesignsStore();
const { items } = storeToRefs(store);

// Trim to 10 in the rail itself even if the store happens to hold more.
// The store caps at 12, this just enforces a clean viewport-fitting tail.
const visible = computed(() => items.value.slice(0, 10));

function open(id: string) {
  void router.push(`/designs/${id}`);
}

function dismiss(id: string, e: Event) {
  e.stopPropagation();
  e.preventDefault();
  store.remove(id);
}
</script>

<template>
  <section v-if="visible.length" class="page-section pb-3">
    <div class="itta-section">
      <h2 class="itta-section-title">Pick up where you left off</h2>
      <button
        v-if="visible.length > 1"
        type="button"
        class="itta-section-link bg-transparent border-0 cursor-pointer"
        @click="store.clear()"
      >
        Clear
      </button>
    </div>
    <div class="flex gap-2.5 px-5 overflow-x-auto no-scrollbar">
      <article
        v-for="d in visible"
        :key="d.id"
        class="group relative w-[110px] flex-shrink-0 cursor-pointer"
        @click="open(d.id)"
      >
        <!-- Image tile with swatch fallback layered behind. The swatch sits
             at full opacity under the image and shows through if the image
             slot is empty (delisted design, missing url, etc.) so the card
             never reads as broken. -->
        <div class="relative w-[110px] h-[110px] rounded-lg overflow-hidden">
          <div class="absolute inset-0" :style="{ background: d.swatch }" />
          <img
            v-if="d.imageUrl"
            :src="d.imageUrl"
            :alt="d.title"
            loading="lazy"
            class="absolute inset-0 w-full h-full object-cover"
          />
          <!-- Dismiss chip — tucks into the top-right of the tile,
               appears on hover (desktop) and is always-on for touch. -->
          <button
            type="button"
            class="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/45 text-white grid place-items-center backdrop-blur-sm transition-opacity opacity-0 group-hover:opacity-100 focus-visible:opacity-100 touch:opacity-100"
            :aria-label="`Remove ${d.title} from recently viewed`"
            @click="(e) => dismiss(d.id, e)"
          >
            <IconX :size="11" />
          </button>
        </div>
        <div class="px-0.5 pt-1.5">
          <div class="text-[11px] font-bold text-ink-1 truncate">{{ d.title }}</div>
          <div class="text-[11px] font-bold text-navy-1 mt-0.5 tabular-nums">
            {{ formatNaira(d.price, { compact: true }) }}
          </div>
        </div>
      </article>
    </div>
  </section>
</template>

<style scoped>
/* The dismiss chip is hover-only on desktop but always visible on touch
   devices so mobile users can actually use it. `@media (hover: none)`
   targets touch-primary surfaces. */
@media (hover: none) {
  .touch\:opacity-100 {
    opacity: 1;
  }
}
</style>
