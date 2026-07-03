<script setup lang="ts">
interface Props {
  /** width, Tailwind w-* utility or arbitrary, e.g. 'w-1/2' or 'w-[80px]' */
  w?: string;
  /** height, Tailwind h-* utility */
  h?: string;
  /** Round corners: 'sm' (default), 'md', 'lg', 'full' */
  rounded?: 'sm' | 'md' | 'lg' | 'full';
}
const props = withDefaults(defineProps<Props>(), {
  w: 'w-full',
  h: 'h-4',
  rounded: 'sm',
});
const roundedClass: Record<NonNullable<Props['rounded']>, string> = {
  sm: 'rounded-md',
  md: 'rounded-lg',
  lg: 'rounded-card',
  full: 'rounded-full',
};
</script>

<template>
  <div :class="['itta-skeleton', props.w, props.h, roundedClass[props.rounded]]" />
</template>

<style scoped>
.itta-skeleton {
  /* System greys: line #E2E8F0 → panel #F8FAFC sweep. */
  background: linear-gradient(
    90deg,
    rgba(226, 232, 240, 0.7) 0%,
    rgba(248, 250, 252, 0.9) 50%,
    rgba(226, 232, 240, 0.7) 100%
  );
  background-size: 468px 100%;
  animation: shimmer 1.4s ease-in-out infinite;
}
</style>
