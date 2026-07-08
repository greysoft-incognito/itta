<script setup lang="ts">
import { computed, markRaw, type Component } from 'vue';
import { RouterLink, useRoute } from 'vue-router';
import IconNavHome from '@/components/icons/IconNavHome.vue';
import IconNavPosts from '@/components/icons/IconNavPosts.vue';
import IconNavMarket from '@/components/icons/IconNavMarket.vue';
import IconNavOrders from '@/components/icons/IconNavOrders.vue';
import IconNavProfile from '@/components/icons/IconNavProfile.vue';
import IconNavInbox from '@/components/icons/IconNavInbox.vue';
import IconNavJobs from '@/components/icons/IconNavJobs.vue';
import IconNavListings from '@/components/icons/IconNavListings.vue';
import IconNavWallet from '@/components/icons/IconNavWallet.vue';
import IconNavCurate from '@/components/icons/IconNavCurate.vue';

export type NavIconKey =
  | 'home'
  | 'posts'
  | 'market'
  | 'orders'
  | 'profile'
  | 'inbox'
  | 'jobs'
  | 'listings'
  | 'wallet'
  | 'curate';

export interface NavItem {
  label: string;
  to: string;
  icon: NavIconKey;
}

interface Props {
  items: NavItem[];
}
const props = defineProps<Props>();

const ICON_MAP: Record<NavIconKey, Component> = {
  home: markRaw(IconNavHome),
  posts: markRaw(IconNavPosts),
  market: markRaw(IconNavMarket),
  orders: markRaw(IconNavOrders),
  profile: markRaw(IconNavProfile),
  inbox: markRaw(IconNavInbox),
  jobs: markRaw(IconNavJobs),
  listings: markRaw(IconNavListings),
  wallet: markRaw(IconNavWallet),
  curate: markRaw(IconNavCurate),
};

const route = useRoute();

// Role roots only match exactly (otherwise "/client" prefixes every route).
const ROLE_ROOTS = new Set(['/client', '/tailor', '/seller', '/curator', '/']);

function matchLen(item: NavItem): number {
  if (route.path === item.to) return item.to.length;
  if (ROLE_ROOTS.has(item.to)) return -1; // roots: exact only
  if (route.path.startsWith(item.to + '/')) return item.to.length;
  return -1;
}

// Highlight only the single best (longest) matching tab.
const activeTo = computed(() => {
  let best: { to: string; len: number } | null = null;
  for (const item of props.items) {
    const len = matchLen(item);
    if (len >= 0 && (!best || len > best.len)) best = { to: item.to, len };
  }
  return best?.to ?? null;
});

function isActive(to: string): boolean {
  return activeTo.value === to;
}
</script>

<template>
  <!-- Teleport to body so the nav stays anchored to the viewport when an
       ancestor (e.g. the notifications-drawer push wrapper) applies a CSS
       transform. `transform` on an ancestor establishes a containing block
       for `position: fixed` descendants, which would otherwise drag the
       nav along with the page during the drawer's slide-in. -->
  <Teleport to="body">
    <!-- The nav stays rendered when right-slide drawers (notifications,
         search) are open. They sit at z-[90] with an opaque background,
         so they cover the nav (z-50) by stacking once they've finished
         sliding in. Hiding the nav explicitly with v-show used to flash
         the page underneath during the 280ms drawer slide, because the
         nav vanished instantly while the drawer hadn't yet reached the
         bottom-left corner. -->
    <nav class="itta-bottom-nav">
      <RouterLink
        v-for="item in items"
        :key="item.to"
        :to="item.to"
        :class="['itta-bottom-tab relative', isActive(item.to) && 'on']"
      >
        <span class="itta-tab-pill">
          <component :is="ICON_MAP[item.icon]" :size="22" :filled="isActive(item.to)" />
        </span>
        <span class="text-xs font-medium">{{ item.label }}</span>
      </RouterLink>
    </nav>
  </Teleport>
</template>
