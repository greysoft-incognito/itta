<script setup lang="ts">
import { computed } from 'vue';
import { RouterView, useRoute } from 'vue-router';
import BottomNav, { type NavItem } from '@/components/layout/BottomNav.vue';

const items: NavItem[] = [
  { label: 'Home', to: '/client', icon: 'home' },
  { label: 'Feeds', to: '/client/posts', icon: 'posts' },
  { label: 'Market', to: '/marketplace', icon: 'market' },
  { label: 'Orders', to: '/orders', icon: 'orders' },
  { label: 'Profile', to: '/client/profile', icon: 'profile' },
];

// Bottom nav shows on root tab pages only. Detail/nested pages reclaim the
// bottom for a contextual <BottomActionBar>. Path-equality match.
const route = useRoute();
const isRoot = computed(() => items.some((i) => i.to === route.path));
</script>

<template>
  <div class="min-h-screen pb-[88px]">
    <!-- Cache every visited URL so navigating away and back preserves scroll,
         fetched lists, and form state. Keyed by `slotRoute.fullPath` so distinct
         URLs (e.g. /client/orders/abc vs /client/orders/xyz) each get their
         own cached instance. Max 20 bounds memory.
         The fade transition only fires for root-tab navigation (Home / Posts
         / Market / Orders / Profile), sub-pages mount instantly with no
         transition, matching native app feel. -->
    <RouterView v-slot="{ Component, route: slotRoute }">
      <KeepAlive :max="20">
        <component :is="Component" :key="slotRoute.fullPath" />
      </KeepAlive>
    </RouterView>
    <BottomNav v-if="isRoot" :items="items" />
  </div>
</template>
