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
      'absolute top-0 -right-1.5 min-w-5 h-5 px-1 rounded-full text-xs font-medium grid place-items-center border border-white shadow-sm tabular-nums',
      tone === 'coral' && 'bg-cui-err text-white',
      tone === 'gold' && 'bg-cui-accent text-white',
      tone === 'teal' && 'bg-cui-ok text-white',
      tone === 'navy' && 'bg-cui-ink text-white',
    ]"
    >{{ label }}</span
  >
</template>
