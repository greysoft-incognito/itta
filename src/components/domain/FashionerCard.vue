<script setup lang="ts">
import { computed } from 'vue';
import { formatNaira } from '@/utils/format';
import { avatarImage } from '@/utils/images';
import type { Fashioner } from '@/types/domain';

interface Props {
  fashioner: Pick<
    Fashioner,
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
const imageSrc = computed(() => props.fashioner.avatarUrl || avatarImage(props.fashioner.id));
const specStr = computed(() => props.fashioner.specialisms.slice(0, 3).join(' · '));
const oftenLate = computed(
  () => props.fashioner.reliabilityScore != null && props.fashioner.reliabilityScore < 60,
);
</script>

<template>
  <article
    class="w-[140px] flex-shrink-0 bg-white border border-line rounded-card overflow-hidden cursor-pointer shadow-card transition-all hover:border-gold hover:-translate-y-0.5 hover:shadow-lift"
  >
    <div class="h-[120px] relative overflow-hidden bg-warm">
      <img
        :src="imageSrc"
        :alt="fashioner.name"
        loading="lazy"
        class="absolute inset-0 w-full h-full object-cover"
      />
      <span
        v-if="fashioner.proSubscriber"
        class="absolute top-2 right-2 bg-gold text-navy-1 text-[8px] font-extrabold px-2 py-0.5 rounded-md tracking-wider z-10"
      >
        PRO
      </span>
      <span
        v-if="fashioner.online"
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
      <div class="text-xs font-bold text-ink-1 truncate">{{ fashioner.name }}</div>
      <div class="text-[9.5px] text-ink-3 leading-tight truncate mt-0.5">{{ specStr }}</div>
      <div class="flex items-center gap-1.5 mt-1.5">
        <span class="text-[10px] font-extrabold text-gold">★ {{ fashioner.rating.toFixed(1) }}</span>
        <span class="text-[9px] text-ink-3">({{ fashioner.reviewCount }})</span>
        <span class="ml-auto text-[9px] font-bold text-navy-1 bg-warm px-1.5 py-0.5 rounded-md">
          {{ formatNaira(fashioner.startingPrice, { compact: true }) }}+
        </span>
      </div>
    </div>
  </article>
</template>
