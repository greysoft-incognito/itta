<script setup lang="ts">
interface Props {
  tone?: 'gold' | 'teal' | 'coral' | 'navy';
  filled?: boolean;
}
const props = withDefaults(defineProps<Props>(), { tone: 'gold', filled: true });
const cls: Record<NonNullable<Props['tone']>, string> = {
  gold: 'bg-gold text-navy-1',
  teal: 'bg-teal text-white',
  coral: 'bg-coral text-white',
  navy: 'bg-navy-1 text-white',
};
const outline: Record<NonNullable<Props['tone']>, string> = {
  gold: 'border-gold text-gold-dark',
  teal: 'border-teal text-teal',
  coral: 'border-coral text-coral',
  navy: 'border-navy-1 text-navy-1',
};
</script>

<template>
  <span
    :class="[
      'inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[9px] font-extrabold tracking-wider',
      filled ? cls[props.tone] : `border ${outline[props.tone]}`,
    ]"
  >
    <slot />
  </span>
</template>
