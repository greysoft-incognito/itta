<script setup lang="ts">
import { computed } from 'vue';
import { formatNaira } from '@/utils/format';
import { designImageFor } from '@/utils/images';
import type { Design } from '@/types/domain';

interface Props {
  design: Design;
  /** Show the wishlist heart in the top-right corner. Hidden on home rails. */
  showHeart?: boolean;
}
const props = withDefaults(defineProps<Props>(), { showHeart: true });
defineEmits<{ toggleBookmark: [id: string] }>();

const imageSrc = computed(() => designImageFor(props.design));
</script>

<template>
  <article
    class="w-[200px] h-[250px] flex-shrink-0 rounded-[18px] overflow-hidden relative cursor-pointer transition-transform hover:scale-[1.02] bg-warm"
  >
    <!-- Image background, no tint overlay so the photo reads at full quality -->
    <img
      :src="imageSrc"
      :alt="design.title"
      loading="lazy"
      class="absolute inset-0 w-full h-full object-cover"
    />

    <button
      v-if="design.isPremium"
      class="absolute top-3 left-3 bg-navy-1/75 px-2 py-1 rounded-md flex items-center gap-1 text-[8px] font-bold text-gold z-10"
      type="button"
      @click.stop
    >
      <svg viewBox="0 0 24 24" class="w-2.5 h-2.5 stroke-gold fill-none" stroke-width="2">
        <rect x="3" y="11" width="18" height="11" rx="2" />
        <path d="M7 11V7a5 5 0 0110 0v4" />
      </svg>
      PREMIUM
    </button>
    <button
      v-if="showHeart"
      type="button"
      class="absolute top-3 right-3 w-[30px] h-[30px] rounded-full bg-white/20 backdrop-blur grid place-items-center transition-colors hover:bg-coral/80 z-10"
      :aria-label="design.bookmarked ? 'Remove from wishlist' : 'Add to wishlist'"
      @click.stop="$emit('toggleBookmark', design.id)"
    >
      <svg
        viewBox="0 0 24 24"
        class="w-3.5 h-3.5 stroke-white fill-none"
        :class="design.bookmarked && 'fill-coral stroke-coral'"
        stroke-width="2"
      >
        <path
          d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z"
        />
      </svg>
    </button>
    <!-- Text overlay: gradient confined to the bottom third so the photo
         dominates the rest of the card. Tightened so it doesn't creep up
         the image; title truncates with ellipsis on a single line so a
         long name doesn't force the overlay to grow. -->
    <div
      class="absolute inset-x-0 bottom-0 pt-6 px-3.5 pb-3 z-10"
      style="background: linear-gradient(to bottom, rgba(10,15,26,0) 0%, rgba(10,15,26,0.4) 55%, rgba(10,15,26,0.88) 100%)"
    >
      <h3
        class="font-display text-[14px] font-bold text-white leading-tight truncate"
        style="text-shadow: 0 2px 8px rgba(0, 0, 0, 0.5)"
        :title="design.title"
      >
        {{ design.title }}
      </h3>
      <div class="text-[10px] text-white/80 mt-0.5 truncate">
        by {{ design.creatorName }}<span v-if="design.rating"> · ★ {{ design.rating.toFixed(1) }}</span>
      </div>
      <div class="flex items-center justify-between mt-1.5 gap-2">
        <span class="text-[13px] font-extrabold font-display text-white truncate">
          <template v-if="design.isPremium">
            <span class="text-gold">Itta Plus</span>
          </template>
          <template v-else>{{ formatNaira(design.price) }}</template>
        </span>
        <span class="text-[8px] font-bold text-white/70 bg-black/30 px-2 py-0.5 rounded-md tracking-wider shrink-0">
          {{ design.fashionId }}
        </span>
      </div>
    </div>
  </article>
</template>
