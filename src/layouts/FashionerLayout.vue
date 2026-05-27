<script setup lang="ts">
import { RouterView } from 'vue-router';
import BottomNav, { type NavItem } from '@/components/layout/BottomNav.vue';

const items: NavItem[] = [
  { label: 'Home', to: '/fashioner', icon: 'home' },
  { label: 'Requests', to: '/fashioner/requests', icon: 'inbox' },
  { label: 'Jobs', to: '/fashioner/jobs', icon: 'jobs' },
  { label: 'Listings', to: '/fashioner/listings', icon: 'listings' },
  { label: 'Profile', to: '/fashioner/profile', icon: 'profile' },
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
