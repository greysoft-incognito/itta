<script setup>
// The real itta brand mark (itta_halo.png, copied from the main app to
// public/itta-logo.png). `tone="light"` inverts it to white for dark/navy
// backgrounds; default `dark` is the black-ink mark for light surfaces.
defineProps({
  tone: { type: String, default: 'dark' }, // 'dark' | 'light'
  height: { type: Number, default: 32 },
});
</script>

<template>
  <img
    src="/itta-logo.png"
    alt="itta"
    :style="{ height: `${height}px`, width: 'auto' }"
    :class="tone === 'light' ? 'logo-invert' : ''"
    draggable="false"
  />
</template>

<style scoped>
.logo-invert {
  filter: brightness(0) invert(1);
}
</style>
