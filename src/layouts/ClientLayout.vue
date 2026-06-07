<script setup lang="ts">
import { computed } from 'vue';
import { RouterView, useRoute } from 'vue-router';
import BottomNav, { type NavItem } from '@/components/layout/BottomNav.vue';

const items: NavItem[] = [
  { label: 'Home', to: '/client', icon: 'home' },
  { label: 'Posts', to: '/client/posts', icon: 'posts' },
  { label: 'Market', to: '/marketplace', icon: 'market' },
  { label: 'Orders', to: '/client/orders', icon: 'orders' },
  { label: 'Profile', to: '/client/profile', icon: 'profile' },
];

// Bottom nav shows on root tab pages only. Detail/nested pages reclaim the
// bottom for a contextual <BottomActionBar>. Path-equality match.
// The pb-[88px] is unconditional, both nav and action bar are ~the same
// height, and either occupies the bottom; the padding keeps page content
// from sliding under whichever one is rendered (and is harmless on the
// rare nested page with neither).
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
