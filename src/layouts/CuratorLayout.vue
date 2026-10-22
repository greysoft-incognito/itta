<script setup lang="ts">
import { computed } from 'vue';
import { RouterView, useRoute } from 'vue-router';
import BottomNav, { type NavItem } from '@/components/layout/BottomNav.vue';

const items: NavItem[] = [
  { label: 'Home', to: '/curator', icon: 'home' },
  { label: 'Submit', to: '/curator/submit', icon: 'curate' },
  { label: 'Library', to: '/curator/library', icon: 'listings' },
  { label: 'Designers', to: '/curator/designers', icon: 'profile' },
];

const route = useRoute();
const isRoot = computed(() => items.some((i) => i.to === route.path));
</script>

<template>
  <div class="min-h-screen pb-[88px]">
    <!-- Cache every visited URL, see ClientLayout for rationale. Fade
         transition only for root-tab navigation. -->
    <RouterView v-slot="{ Component, route: slotRoute }">
      <KeepAlive :max="20">
        <component :is="Component" :key="slotRoute.fullPath" />
      </KeepAlive>
    </RouterView>
    <BottomNav v-if="isRoot" :items="items" />
  </div>
</template>
