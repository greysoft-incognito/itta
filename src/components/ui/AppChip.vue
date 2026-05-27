<script setup lang="ts">
interface Props {
  tone?: 'gold' | 'teal' | 'coral' | 'navy' | 'warm';
  size?: 'sm' | 'md';
  filled?: boolean;
}
const props = withDefaults(defineProps<Props>(), {
  tone: 'warm',
  size: 'sm',
  filled: false,
});
const toneClass: Record<NonNullable<Props['tone']>, string> = {
  gold: 'bg-gold-light text-gold-dark',
  teal: 'bg-teal-light text-teal',
  coral: 'bg-coral-light text-coral',
  navy: 'bg-navy-1 text-white',
  warm: 'bg-warm text-ink-2',
};
const filledClass: Record<NonNullable<Props['tone']>, string> = {
  gold: 'bg-gold text-navy-1',
  teal: 'bg-teal text-white',
  coral: 'bg-coral text-white',
  navy: 'bg-navy-1 text-white',
  warm: 'bg-ink-2 text-white',
};
</script>

<template>
  <span
    :class="[
      'itta-chip',
      filled ? filledClass[props.tone] : toneClass[props.tone],
      size === 'md' ? 'px-3.5 py-2 text-[11px]' : 'px-2.5 py-1 text-[10px]',
    ]"
  >
    <slot />
  </span>
</template>
