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
// Tone names are the caller-facing API (unchanged); the paint maps to the
// itta system: gold→accent, teal→ok, coral→err, navy→ink, warm→panel.
const toneClass: Record<NonNullable<Props['tone']>, string> = {
  gold: 'bg-cui-accent/10 text-cui-accent-deep',
  teal: 'bg-cui-ok/10 text-cui-ok',
  coral: 'bg-cui-err/10 text-cui-err',
  navy: 'bg-cui-ink text-white',
  warm: 'bg-cui-panel text-cui-body',
};
const filledClass: Record<NonNullable<Props['tone']>, string> = {
  gold: 'bg-cui-accent text-white',
  teal: 'bg-cui-ok text-white',
  coral: 'bg-cui-err text-white',
  navy: 'bg-cui-ink text-white',
  warm: 'bg-cui-slate text-white',
};
</script>

<template>
  <span
    :class="[
      'itta-chip',
      filled ? filledClass[props.tone] : toneClass[props.tone],
      size === 'md' ? 'px-3 py-1.5 text-sm' : 'px-2.5 py-1 text-xs',
    ]"
  >
    <slot />
  </span>
</template>
