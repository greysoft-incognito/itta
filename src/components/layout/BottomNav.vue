<script setup lang="ts">
import { computed, markRaw, type Component } from 'vue';
import { RouterLink, useRoute } from 'vue-router';
import { notificationsApi } from '@/services/api/notifications';
import { useRequest } from '@/services/alova';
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

// Coral dot on the Profile tab when there are unread notifications.
const { data: unread } = useRequest(() => notificationsApi.unreadCount(), {
  immediate: true,
  initialData: { unread: 0 },
});
const hasUnread = computed(() => (unread.value?.unread ?? 0) > 0);

function showDot(item: NavItem): boolean {
  return item.icon === 'profile' && hasUnread.value;
}

// Role roots only match exactly (otherwise "/client" prefixes every route).
const ROLE_ROOTS = new Set(['/client', '/creator', '/seller', '/curator', '/']);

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
  <nav class="itta-bottom-nav">
    <RouterLink
      v-for="item in items"
      :key="item.to"
      :to="item.to"
      :class="['itta-bottom-tab relative', isActive(item.to) && 'on']"
    >
      <span
        v-if="showDot(item)"
        class="absolute top-0.5 right-3 w-2 h-2 rounded-full bg-coral border-2 border-white"
      />
      <component :is="ICON_MAP[item.icon]" :size="22" />
      <span class="text-[9.5px] font-semibold">{{ item.label }}</span>
    </RouterLink>
  </nav>
</template>
