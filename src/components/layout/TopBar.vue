<script setup lang="ts">
import BackButton from './BackButton.vue';

interface Props {
  title?: string;
  tone?: 'light' | 'dark';
  showBack?: boolean;
  backFallback?: string;
  transparent?: boolean;
}
withDefaults(defineProps<Props>(), {
  title: '',
  tone: 'light',
  showBack: true,
  backFallback: '/',
  transparent: false,
});
</script>

<template>
  <header
    :class="[
      'flex items-center justify-between px-5 pb-3',
      transparent
        ? 'relative bg-transparent border-0'
        : tone === 'dark'
          ? 'sticky top-0 z-50 bg-cui-ink/95 backdrop-blur-md border-b border-white/10'
          : 'sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-cui-line',
    ]"
    style="padding-top: max(0.875rem, env(safe-area-inset-top))"
  >
    <BackButton v-if="showBack" :fallback="backFallback" :tone="tone" />
    <span v-else class="w-9 h-9" />
    <h1 :class="['text-base font-bold', tone === 'dark' ? 'text-white' : 'text-cui-ink']">
      {{ title }}
    </h1>
    <div class="flex items-center gap-2">
      <slot name="action" />
      <span v-if="!$slots.action" class="w-9 h-9" />
    </div>
  </header>
</template>
