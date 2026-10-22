<script setup lang="ts">
// Avatar with an image when available, falling back to colourful initials.
import { computed } from 'vue';

const props = withDefaults(
  defineProps<{ name?: string | null; src?: string | null; size?: number }>(),
  {
    name: null,
    src: null,
    size: 36,
  },
);

const initials = computed(() => {
  const parts = (props.name || '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  return (parts[0][0] + (parts[1]?.[0] ?? '')).toUpperCase();
});

// Deterministic background from the name so avatars are stable + distinguishable.
const bg = computed(() => {
  const palette = ['#2A1A08', '#0D1B2A', '#1B4332', '#3A0CA3', '#7B2D26', '#5A189A'];
  let hash = 0;
  for (const ch of props.name || '?') hash = (hash + ch.charCodeAt(0)) % palette.length;
  return palette[hash];
});
</script>

<template>
  <span
    class="inline-grid place-items-center rounded-full overflow-hidden shrink-0 text-white font-bold"
    :style="{
      width: `${size}px`,
      height: `${size}px`,
      fontSize: `${size * 0.4}px`,
      background: src ? '#eee' : bg,
    }"
  >
    <img v-if="src" :src="src" :alt="name || 'avatar'" class="w-full h-full object-cover" />
    <span v-else>{{ initials }}</span>
  </span>
</template>
