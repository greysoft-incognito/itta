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
    | 'plan'
    | 'online'
    | 'avatarUrl'
    | 'reliabilityScore'
  >;
}
const props = defineProps<Props>();
// API avatar only, no url means an initials tile, never a stock portrait.
const imageSrc = computed(() => props.tailor.avatarUrl || null);
const initials = computed(() => initialsOf(props.tailor.name).toUpperCase());
const specStr = computed(() => props.tailor.specialisms.slice(0, 3).join(' · '));
const oftenLate = computed(
  () => props.tailor.reliabilityScore != null && props.tailor.reliabilityScore < 60,
);
</script>

<template>
  <article
    class="w-[140px] flex-shrink-0 bg-white border border-cui-line rounded-card overflow-hidden cursor-pointer transition-all hover:border-cui-accent hover:-translate-y-0.5"
  >
    <div class="h-[120px] relative overflow-hidden bg-cui-panel">
      <img
        v-if="imageSrc"
        :src="imageSrc"
        :alt="tailor.name"
        loading="lazy"
        class="absolute inset-0 w-full h-full object-cover"
      />
      <div
        v-else
        class="absolute inset-0 grid place-items-center font-display font-bold text-2xl text-cui-slate"
      >
        {{ initials }}
      </div>
    </div>
    <div class="px-3 py-2.5">
      <div class="flex items-center gap-1.5">
        <span
          v-if="tailor.online"
          class="w-1.5 h-1.5 rounded-full bg-cui-ok shrink-0"
          aria-label="Online"
        />
        <span class="text-xs font-bold text-cui-ink truncate">{{ tailor.name }}</span>
      </div>
      <div class="text-xs text-cui-mute leading-4 truncate mt-0.5">{{ specStr }}</div>
      <div class="flex items-center gap-1.5 mt-1.5">
        <span class="text-xs font-semibold text-cui-accent whitespace-nowrap">
          ★ {{ tailor.rating.toFixed(1) }}
          <span class="font-normal text-cui-mute">({{ tailor.reviewCount }})</span>
        </span>
        <span
          v-if="tailor.proSubscriber"
          class="ml-auto text-xs font-medium text-cui-accent-deep bg-cui-accent/10 px-1.5 py-0.5 rounded tracking-wide uppercase"
          >{{ tailor.plan?.name ?? 'Pro' }}</span
        >
      </div>
      <div
        v-if="oftenLate"
        class="mt-1.5 text-xs font-normal text-cui-warn inline-flex items-center gap-1"
      >
        <span>⚠</span><span>Often late</span>
      </div>
    </div>
  </article>
</template>
