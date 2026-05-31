<script setup lang="ts">
import { computed } from 'vue';
import { RouterLink, useRoute } from 'vue-router';
import { notificationsApi } from '@/services/api/notifications';
import { useAuthStore } from '@/stores/auth';

export interface NavItem {
  label: string;
  to: string;
  icon: 'home' | 'posts' | 'market' | 'orders' | 'profile' | 'inbox' | 'jobs' | 'listings';
}

interface Props {
  items: NavItem[];
}
const props = defineProps<Props>();

const route = useRoute();
const auth = useAuthStore();

// Coral dot on the Profile tab when there are unread notifications.
const hasUnread = computed(() =>
  auth.role ? notificationsApi.unreadCount(auth.role) > 0 : false,
);

function showDot(item: NavItem): boolean {
  return item.icon === 'profile' && hasUnread.value;
}

// Role roots only match exactly (otherwise "/sewee" prefixes every route).
const ROLE_ROOTS = new Set(['/sewee', '/fashioner', '/']);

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
      <svg
        viewBox="0 0 24 24"
        class="w-[22px] h-[22px] fill-none stroke-current"
        stroke-width="1.8"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <template v-if="item.icon === 'home'">
          <path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z" />
          <polyline points="9 22 9 12 15 12 15 22" />
        </template>
        <template v-else-if="item.icon === 'posts'">
          <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" />
        </template>
        <template v-else-if="item.icon === 'market'">
          <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z" />
          <line x1="3" y1="6" x2="21" y2="6" />
          <path d="M16 10a4 4 0 01-8 0" />
        </template>
        <template v-else-if="item.icon === 'orders'">
          <rect x="3" y="3" width="18" height="18" rx="2" />
          <path d="M3 9h18M9 21V9" />
        </template>
        <template v-else-if="item.icon === 'profile'">
          <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" />
          <circle cx="12" cy="7" r="4" />
        </template>
        <template v-else-if="item.icon === 'inbox'">
          <polyline points="22 12 16 12 14 15 10 15 8 12 2 12" />
          <path
            d="M5.45 5.11L2 12v6a2 2 0 002 2h16a2 2 0 002-2v-6l-3.45-6.89A2 2 0 0016.76 4H7.24a2 2 0 00-1.79 1.11z"
          />
        </template>
        <template v-else-if="item.icon === 'jobs'">
          <path
            d="M14.7 6.3a1 1 0 000 1.4l1.6 1.6a1 1 0 001.4 0l3.77-3.77a6 6 0 01-7.94 7.94l-6.91 6.91a2.12 2.12 0 01-3-3l6.91-6.91a6 6 0 017.94-7.94l-3.76 3.76z"
          />
        </template>
        <template v-else-if="item.icon === 'listings'">
          <path d="M3 3h7v7H3z" />
          <path d="M14 3h7v7h-7z" />
          <path d="M14 14h7v7h-7z" />
          <path d="M3 14h7v7H3z" />
        </template>
      </svg>
      <span class="text-[9.5px] font-semibold">{{ item.label }}</span>
    </RouterLink>
  </nav>
</template>
