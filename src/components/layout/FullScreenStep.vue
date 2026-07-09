<script setup lang="ts">
interface Props {
  current: number; // 1-indexed
  total: number;
  label?: string; // e.g. "STEP 2 OF 4"
}
defineProps<Props>();
</script>

<template>
  <div class="flex gap-1.5 px-5 pt-3">
    <div
      v-for="i in total"
      :key="i"
      :class="['flex-1 h-[3px] rounded-sm', i <= current ? 'bg-cui-accent' : 'bg-cui-line']"
    />
  </div>
  <div class="px-5 pt-4">
    <div v-if="label" class="text-xs font-medium text-cui-accent tracking-wider mb-2">
      {{ label }}
    </div>
    <slot name="title" />
  </div>
  <div class="px-5 pb-4">
    <slot />
  </div>
</template>
