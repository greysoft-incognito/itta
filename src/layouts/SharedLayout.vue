<script setup lang="ts">
import { computed } from 'vue';
import { RouterView, useRoute } from 'vue-router';
import BottomNav, { type NavItem } from '@/components/layout/BottomNav.vue';
import { useAuthStore } from '@/stores/auth';

// Layout for surfaces that BOTH roles can access (marketplace, fashioner profiles,
// designs, catalogs, search). The bottom nav adapts to whoever is signed in.

const auth = useAuthStore();

const seweeItems: NavItem[] = [
  { label: 'Home', to: '/sewee', icon: 'home' },
  { label: 'Posts', to: '/sewee/posts', icon: 'posts' },
  { label: 'Market', to: '/marketplace', icon: 'market' },
  { label: 'Orders', to: '/sewee/orders', icon: 'orders' },
  { label: 'Profile', to: '/sewee/profile', icon: 'profile' },
];

const fashionerItems: NavItem[] = [
  { label: 'Home', to: '/fashioner', icon: 'home' },
  { label: 'Requests', to: '/fashioner/requests', icon: 'inbox' },
  { label: 'Market', to: '/marketplace', icon: 'market' },
  { label: 'Jobs', to: '/fashioner/jobs', icon: 'jobs' },
  { label: 'Profile', to: '/fashioner/profile', icon: 'profile' },
];

const items = computed(() => (auth.role === 'fashioner' ? fashionerItems : seweeItems));

// Bottom nav shows on root tab pages only. Nested pages reclaim the bottom
// for a contextual <BottomActionBar>. Path-equality match.
// pb-[88px] is unconditional — both nav and action bar are ~the same height
// and either may occupy the bottom; the padding keeps content from sliding
// under whichever one is rendered.
const route = useRoute();
const isRoot = computed(() => items.value.some((i) => i.to === route.path));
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
