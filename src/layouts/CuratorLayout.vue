<script setup lang="ts">
import { computed } from 'vue';
import { RouterView, useRoute } from 'vue-router';
import BottomNav, { type NavItem } from '@/components/layout/BottomNav.vue';

const items: NavItem[] = [
  { label: 'Home', to: '/curator', icon: 'home' },
  { label: 'Submit', to: '/curator/submit', icon: 'curate' },
  { label: 'Library', to: '/curator/library', icon: 'listings' },
  { label: 'Designers', to: '/curator/designers', icon: 'profile' },
];

const route = useRoute();
const isRoot = computed(() => items.some((i) => i.to === route.path));
</script>

<template>
  <div class="min-h-screen bg-white pb-[88px]">
    <RouterView v-slot="{ Component, route }">
      <div :key="route.path" class="route-fade">
        <component :is="Component" />
      </div>
    </RouterView>
    <BottomNav v-if="isRoot" :items="items" />
  </div>
</template>
