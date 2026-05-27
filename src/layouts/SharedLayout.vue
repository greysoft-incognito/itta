<script setup lang="ts">
import { computed } from 'vue';
import { RouterView } from 'vue-router';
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
</script>

<template>
  <div class="min-h-screen bg-cream pb-[88px]">
    <RouterView v-slot="{ Component, route }">
      <Transition name="page" mode="out-in">
        <component :is="Component" :key="route.path" />
      </Transition>
    </RouterView>
    <BottomNav :items="items" />
  </div>
</template>
