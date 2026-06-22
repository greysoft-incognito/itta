<script setup lang="ts">
import { computed } from 'vue';
import { RouterView, useRoute } from 'vue-router';
import BottomNav, { type NavItem } from '@/components/layout/BottomNav.vue';

const items: NavItem[] = [
  { label: 'Home', to: '/client', icon: 'home' },
  { label: 'Posts', to: '/client/posts', icon: 'posts' },
  { label: 'Market', to: '/marketplace', icon: 'market' },
  { label: 'Orders', to: '/client/orders', icon: 'orders' },
  { label: 'Profile', to: '/client/profile', icon: 'profile' },
];

// Bottom nav shows on root tab pages only. Detail/nested pages reclaim the
// bottom for a contextual <BottomActionBar>. Path-equality match.
const route = useRoute();
const isRoot = computed(() => items.some((i) => i.to === route.path));

// KeepAlive cache for the root tabs only — switching between Home / Posts /
// Orders / Profile preserves scroll position, fetched lists, and form state
// instead of re-mounting + re-fetching every time. Detail/sub-pages aren't
// in the include list so they mount fresh on each visit (important because
// /client/orders/:id with different ids would otherwise share a cached
// instance with the wrong data).
const KEEP_ALIVE_ROOTS = ['HomePage', 'SewPostsListPage', 'OrdersPage', 'ClientProfilePage'];
</script>

<template>
  <div class="min-h-screen bg-white pb-[88px]">
    <RouterView v-slot="{ Component }">
      <KeepAlive :include="KEEP_ALIVE_ROOTS">
        <component :is="Component" />
      </KeepAlive>
    </RouterView>
    <BottomNav v-if="isRoot" :items="items" />
  </div>
</template>
