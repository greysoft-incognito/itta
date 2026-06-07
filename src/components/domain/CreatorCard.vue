<script setup lang="ts">
import { computed } from 'vue';
import { formatNaira } from '@/utils/format';
import { avatarImage } from '@/utils/images';
import type { Creator } from '@/types/domain';

interface Props {
  creator: Pick<
    Creator,
    | 'id'
    | 'name'
    | 'specialisms'
    | 'rating'
    | 'reviewCount'
    | 'startingPrice'
    | 'proSubscriber'
    | 'online'
    | 'avatarUrl'
    | 'reliabilityScore'
  >;
}
const props = defineProps<Props>();
const imageSrc = computed(() => props.creator.avatarUrl || avatarImage(props.creator.id));
const specStr = computed(() => props.creator.specialisms.slice(0, 3).join(' · '));
const oftenLate = computed(
  () => props.creator.reliabilityScore != null && props.creator.reliabilityScore < 60,
);
</script>

<template>
  <article
    class="w-[140px] flex-shrink-0 bg-white border border-line rounded-card overflow-hidden cursor-pointer transition-all hover:border-gold hover:-translate-y-0.5"
  >
    <div class="h-[120px] relative overflow-hidden bg-warm">
      <img
        :src="imageSrc"
        :alt="creator.name"
        loading="lazy"
        class="absolute inset-0 w-full h-full object-cover"
      />
      <span
        v-if="creator.proSubscriber"
        class="absolute top-2 right-2 bg-gold text-navy-1 text-[8px] font-extrabold px-2 py-0.5 rounded-md tracking-wider z-10"
      >
        PRO
      </span>
      <span
        v-if="creator.online"
        class="absolute bottom-2 left-2 w-2.5 h-2.5 rounded-full bg-[#4DE87A] border-2 border-white z-10"
      />
      <span
        v-if="oftenLate"
        class="absolute bottom-2 right-2 bg-coral text-white text-[8px] font-extrabold px-1.5 py-0.5 rounded-md tracking-wide z-10"
      >
        ⚠ OFTEN LATE
      </span>
    </div>
    <div class="px-3 py-2.5">
      <div class="text-xs font-bold text-ink-1 truncate">{{ creator.name }}</div>
      <div class="text-[9.5px] text-ink-3 leading-tight truncate mt-0.5">{{ specStr }}</div>
      <div class="flex items-center gap-1.5 mt-1.5">
        <span class="text-[10px] font-extrabold text-gold"
          >★ {{ creator.rating.toFixed(1) }}</span
        >
        <span class="text-[9px] text-ink-3">({{ creator.reviewCount }})</span>
        <span class="ml-auto text-[9px] font-bold text-navy-1 bg-warm px-1.5 py-0.5 rounded-md">
          {{ formatNaira(creator.startingPrice, { compact: true }) }}+
        </span>
      </div>
    </div>
  </article>
</template>
