<script setup lang="ts">
import { computed } from 'vue';
import { RouterView, useRoute } from 'vue-router';
import BottomNav, { type NavItem } from '@/components/layout/BottomNav.vue';

const items: NavItem[] = [
  { label: 'Home', to: '/creator', icon: 'home' },
  { label: 'Requests', to: '/creator/requests', icon: 'inbox' },
  { label: 'Jobs', to: '/creator/jobs', icon: 'jobs' },
  { label: 'Listings', to: '/creator/listings', icon: 'listings' },
  { label: 'Profile', to: '/creator/profile', icon: 'profile' },
];

// Bottom nav shows on root tab pages only. Nested pages reclaim the bottom
// for a contextual <BottomActionBar>. Path-equality match.
// pb-[88px] is unconditional, both nav and action bar are ~the same height
// and either may occupy the bottom; the padding keeps content from sliding
// under whichever one is rendered.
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
