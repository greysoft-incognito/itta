<script setup lang="ts">
import { RouterView } from 'vue-router';
import BottomNav, { type NavItem } from '@/components/layout/BottomNav.vue';

const items: NavItem[] = [
  { label: 'Home', to: '/sewee', icon: 'home' },
  { label: 'Posts', to: '/sewee/posts', icon: 'posts' },
  { label: 'Market', to: '/marketplace', icon: 'market' },
  { label: 'Orders', to: '/sewee/orders', icon: 'orders' },
  { label: 'Profile', to: '/sewee/profile', icon: 'profile' },
];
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
