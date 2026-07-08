<script setup lang="ts">
interface Props {
  tone?: 'gold' | 'teal' | 'coral' | 'navy';
  filled?: boolean;
}
const props = withDefaults(defineProps<Props>(), { tone: 'gold', filled: true });
// Tone names are the caller-facing API (unchanged); the paint maps to the
// itta system: gold→accent, teal→ok, coral→err, navy→ink.
const cls: Record<NonNullable<Props['tone']>, string> = {
  gold: 'bg-cui-accent text-white',
  teal: 'bg-cui-ok text-white',
  coral: 'bg-cui-err text-white',
  navy: 'bg-cui-ink text-white',
};
const outline: Record<NonNullable<Props['tone']>, string> = {
  gold: 'border-cui-accent text-cui-accent-deep',
  teal: 'border-cui-ok text-cui-ok',
  coral: 'border-cui-err text-cui-err',
  navy: 'border-cui-ink text-cui-ink',
};
</script>

<template>
  <span
    :class="[
      'inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium tracking-wide',
      filled ? cls[props.tone] : `border ${outline[props.tone]}`,
    ]"
  >
    <slot />
  </span>
</template>
