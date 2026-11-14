<script setup lang="ts">
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import PageHost from '@/components/layout/PageHost.vue';
import BottomNav, { type NavItem } from '@/components/layout/BottomNav.vue';

const items: NavItem[] = [
  { label: 'Home', to: '/seller', icon: 'home' },
  { label: 'Products', to: '/seller/products', icon: 'listings' },
  { label: 'Orders', to: '/seller/orders', icon: 'orders' },
  { label: 'Payouts', to: '/seller/payouts', icon: 'wallet' },
  { label: 'Profile', to: '/seller/profile', icon: 'profile' },
];

// Bottom nav shows on root tab pages only. Nested pages reclaim the bottom
// for a contextual <BottomActionBar>. Path-equality match.
const route = useRoute();
const isRoot = computed(() => items.some((i) => i.to === route.path));
</script>

<template>
  <div class="min-h-screen pb-[88px]">
    <!-- Cache every visited URL, see ClientLayout for rationale. Fade
         transition only for root-tab navigation. -->
    <PageHost />
    <BottomNav v-if="isRoot" :items="items" />
  </div>
</template>
