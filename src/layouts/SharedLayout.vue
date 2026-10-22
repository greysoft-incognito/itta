<script setup lang="ts">
import { computed } from 'vue';
import { RouterView, useRoute } from 'vue-router';
import BottomNav, { type NavItem } from '@/components/layout/BottomNav.vue';
import { useAuthStore } from '@/stores/auth';

// Layout for surfaces that BOTH roles can access (marketplace, tailor profiles,
// designs, catalogs, search). The bottom nav adapts to whoever is signed in.

const auth = useAuthStore();

const clientItems: NavItem[] = [
  { label: 'Home', to: '/client', icon: 'home' },
  { label: 'Feeds', to: '/client/posts', icon: 'posts' },
  { label: 'Market', to: '/marketplace', icon: 'market' },
  { label: 'Orders', to: '/orders', icon: 'orders' },
  { label: 'Profile', to: '/client/profile', icon: 'profile' },
];

const tailorItems: NavItem[] = [
  { label: 'Home', to: '/tailor', icon: 'home' },
  { label: 'Requests', to: '/tailor/requests', icon: 'inbox' },
  { label: 'Market', to: '/marketplace', icon: 'market' },
  { label: 'Jobs', to: '/tailor/jobs', icon: 'jobs' },
  { label: 'Profile', to: '/tailor/profile', icon: 'profile' },
];

const items = computed(() => (auth.role === 'tailor' ? tailorItems : clientItems));

// Bottom nav shows on root tab pages only. Nested pages reclaim the bottom
// for a contextual <BottomActionBar>. Path-equality match.
// pb-[88px] is unconditional, both nav and action bar are ~the same height
// and either may occupy the bottom; the padding keeps content from sliding
// under whichever one is rendered.
const route = useRoute();
const isRoot = computed(() => items.value.some((i) => i.to === route.path));
</script>

<template>
  <div class="min-h-screen pb-[88px]">
    <!-- Cache every visited URL, see ClientLayout for rationale. Fade
         transition only when the destination is a root tab (e.g.
         /marketplace), detail pages mount instantly. -->
    <RouterView v-slot="{ Component, route: slotRoute }">
      <KeepAlive :max="20">
        <component :is="Component" :key="slotRoute.fullPath" />
      </KeepAlive>
    </RouterView>
    <BottomNav v-if="isRoot" :items="items" />
  </div>
</template>
