<script setup lang="ts">
// Small overflow-aware count badge designed to hang on nav icon tiles.
// Hidden when count is 0. Shows "20+" once over the cap (default 20) ,
// matches the convention the rest of the app uses for "you have a lot".
import { computed } from 'vue';

interface Props {
  count: number;
  cap?: number;
  tone?: 'coral' | 'gold' | 'teal' | 'navy';
}
const props = withDefaults(defineProps<Props>(), { cap: 20, tone: 'coral' });

const visible = computed(() => props.count > 0);
const label = computed(() => (props.count > props.cap ? `${props.cap}+` : `${props.count}`));
</script>

<template>
  <span
    v-if="visible"
    :class="[
      'absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full text-[9px] font-extrabold grid place-items-center border-2 border-white shadow-sm tabular-nums',
      tone === 'coral' && 'bg-coral text-white',
      tone === 'gold' && 'bg-gold text-navy-1',
      tone === 'teal' && 'bg-teal text-white',
      tone === 'navy' && 'bg-navy-1 text-white',
    ]"
    >{{ label }}</span
  >
</template>
