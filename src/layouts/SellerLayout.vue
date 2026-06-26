<script setup lang="ts">
import { computed } from 'vue';
import { RouterView, useRoute } from 'vue-router';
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

// KeepAlive cache for the root tabs only — switching between tabs preserves
// scroll, fetched lists, and form state. Detail/sub-pages aren't included so
// they mount fresh on each visit.
const KEEP_ALIVE_ROOTS = [
  'SellerHomePage',
  'SellerListingsPage',
  'SellerOrdersListPage',
  'SellerPayoutsPage',
  'SellerProfileEditorPage',
];
</script>

<template>
  <div class="min-h-screen pb-[88px]">
    <RouterView v-slot="{ Component }">
      <KeepAlive :include="KEEP_ALIVE_ROOTS">
        <component :is="Component" />
      </KeepAlive>
    </RouterView>
    <BottomNav v-if="isRoot" :items="items" />
  </div>
</template>
