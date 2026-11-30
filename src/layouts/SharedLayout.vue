<script setup lang="ts">
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import PageHost from '@/components/layout/PageHost.vue';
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

const sellerItems: NavItem[] = [
  { label: 'Home', to: '/seller', icon: 'home' },
  { label: 'Products', to: '/seller/products', icon: 'listings' },
  { label: 'Market', to: '/marketplace', icon: 'market' },
  { label: 'Orders', to: '/seller/orders', icon: 'orders' },
  { label: 'Profile', to: '/seller/profile', icon: 'profile' },
];

const items = computed(() => {
  if (auth.role === 'tailor') return tailorItems;
  if (auth.role === 'seller') return sellerItems;
  return clientItems;
});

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
    <PageHost />
    <BottomNav v-if="isRoot" :items="items" />
  </div>
</template>
