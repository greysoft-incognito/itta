<script setup lang="ts">
// Square picture of the piece a job is for, or a neutral mark when it has none.
import TIcon from '@/components/tailor/icons/TIcon.vue';
import type { Order } from '@/types/domain';

defineProps<{ order: Order }>();
</script>

<template>
  <div class="bg-tui-panel overflow-hidden relative shrink-0 grid place-items-center text-tui-mute">
    <img
      v-if="order.imageUrl"
      :src="order.imageUrl"
      :alt="order.title"
      loading="lazy"
      class="absolute inset-0 w-full h-full object-cover"
    />
    <TIcon v-else name="scissors" :size="20" />
  </div>
</template>
