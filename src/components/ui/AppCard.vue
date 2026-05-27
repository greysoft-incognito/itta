<script setup lang="ts">
interface Props {
  clickable?: boolean;
  padding?: 'none' | 'sm' | 'md' | 'lg';
}
const props = withDefaults(defineProps<Props>(), { clickable: false, padding: 'md' });
const padClass: Record<NonNullable<Props['padding']>, string> = {
  none: '',
  sm: 'p-3',
  md: 'p-4',
  lg: 'p-5',
};
</script>

<template>
  <div
    :class="[
      'itta-card',
      padClass[props.padding],
      clickable && 'cursor-pointer transition-transform hover:-translate-y-0.5 hover:shadow-lift',
    ]"
  >
    <slot />
  </div>
</template>
