<script setup lang="ts">
import { computed } from 'vue';
import { initialsOf } from '@/utils/format';
import type { Tailor } from '@/types/domain';

interface Props {
  tailor: Pick<
    Tailor,
    | 'id'
    | 'name'
    | 'specialisms'
    | 'rating'
    | 'reviewCount'
    | 'proSubscriber'
    | 'online'
    | 'avatarUrl'
    | 'reliabilityScore'
  >;
}
const props = defineProps<Props>();
// API avatar only — no url means an initials tile, never a stock portrait.
const imageSrc = computed(() => props.tailor.avatarUrl || null);
const initials = computed(() => initialsOf(props.tailor.name).toUpperCase());
const specStr = computed(() => props.tailor.specialisms.slice(0, 3).join(' · '));
const oftenLate = computed(
  () => props.tailor.reliabilityScore != null && props.tailor.reliabilityScore < 60,
);
</script>

<template>
  <article
    class="w-[140px] flex-shrink-0 bg-white border border-line rounded-card overflow-hidden cursor-pointer transition-all hover:border-gold hover:-translate-y-0.5"
  >
    <div class="h-[120px] relative overflow-hidden bg-warm">
      <img
        v-if="imageSrc"
        :src="imageSrc"
        :alt="tailor.name"
        loading="lazy"
        class="absolute inset-0 w-full h-full object-cover"
      />
      <div
        v-else
        class="absolute inset-0 grid place-items-center font-display font-bold text-2xl text-navy-3"
      >
        {{ initials }}
      </div>
    </div>
    <div class="px-3 py-2.5">
      <div class="flex items-center gap-1.5">
        <span
          v-if="tailor.online"
          class="w-1.5 h-1.5 rounded-full bg-[#4DE87A] shrink-0"
          aria-label="Online"
        />
        <span class="text-xs font-bold text-ink-1 truncate">{{ tailor.name }}</span>
      </div>
      <div class="text-[9.5px] text-ink-3 leading-tight truncate mt-0.5">{{ specStr }}</div>
      <div class="flex items-center gap-1.5 mt-1.5">
        <span class="text-[10px] font-bold text-gold whitespace-nowrap">
          ★ {{ tailor.rating.toFixed(1) }}
          <span class="font-normal text-ink-3">({{ tailor.reviewCount }})</span>
        </span>
        <span
          v-if="tailor.proSubscriber"
          class="ml-auto text-[8px] font-bold text-navy-1 bg-gold/30 px-1.5 py-0.5 rounded tracking-wider"
          >PRO</span
        >
      </div>
      <div
        v-if="oftenLate"
        class="mt-1.5 text-[9px] font-normal text-coral inline-flex items-center gap-1"
      >
        <span>⚠</span><span>Often late</span>
      </div>
    </div>
  </article>
</template>
