<script setup lang="ts">
// Detail-page header: a back button, title, optional subtitle, and an actions slot.
import { useRouter } from 'vue-router';

const props = defineProps<{ title: string; sub?: string; back?: string }>();
const router = useRouter();

function goBack (): void {
  if (props.back) {
    void router.push(props.back);
  } else {
    router.back();
  }
}
</script>

<template>
  <header class="flex items-start gap-3 mb-6">
    <button
      class="w-9 h-9 grid place-items-center rounded-lg border border-line bg-white hover:bg-warm shrink-0"
      aria-label="Back"
      @click="goBack"
    >
      <i class="ri-arrow-left-line text-lg" />
    </button>
    <div class="min-w-0 flex-1">
      <h1 class="font-display text-2xl font-extrabold text-navy-1 leading-tight">{{ title }}</h1>
      <p v-if="sub" class="text-sm text-ink-3 mt-0.5">{{ sub }}</p>
    </div>
    <div class="flex items-center gap-2 shrink-0">
      <slot name="actions" />
    </div>
  </header>
</template>
