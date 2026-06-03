<script setup lang="ts">
import logoUrl from '@/assets/itta-logo-black.png';

withDefaults(
  defineProps<{
    /** "dark" = black ink (default, for light backgrounds). "light" = inverted for dark backgrounds. */
    tone?: 'dark' | 'light';
    /** Pixel height. Width auto-scales to the logo's natural aspect ratio. */
    height?: number;
  }>(),
  { tone: 'dark', height: 36 },
);
</script>

<template>
  <img
    :src="logoUrl"
    alt="Itta"
    :style="{ height: `${height}px`, width: 'auto' }"
    :class="[tone === 'light' ? 'itta-logo-invert' : '']"
    draggable="false"
  />
</template>

<style scoped>
.itta-logo-invert {
  filter: brightness(0) invert(1);
}
</style>
