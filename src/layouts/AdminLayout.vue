<script setup lang="ts">
// Admin shell: permission-aware sidebar + routed content on desktop. On mobile it
// is a slim top bar around the dashboard alone; every other admin page stays
// desktop-only. The backend host gate and permissions are the security boundary.
import { computed, onMounted, onUnmounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ADMIN_DESKTOP_WIDTH } from '@/router/admin';
import { useAdminStore } from '@/stores/admin';
import { useAuthStore } from '@/stores/auth';
import {
  ADMIN_SYSTEM_PATH,
  isSystemPath,
  visibleSystemSections,
  type AdminSection,
} from '@/utils/admin-system';

const admin = useAdminStore();
const auth = useAuthStore();
const route = useRoute();
const router = useRouter();

const width = ref(window.innerWidth);
const onResize = () => (width.value = window.innerWidth);
onMounted(() => window.addEventListener('resize', onResize));
onUnmounted(() => window.removeEventListener('resize', onResize));
const isDesktop = computed(() => width.value >= ADMIN_DESKTOP_WIDTH);

const isDashboard = computed(() => route.name === 'admin.dashboard');

function leave(): void {
  if (window.history.state?.back) {
    router.back();
  } else {
    void router.push('/');
  }
}

type NavItem = AdminSection;
type NavLink = Omit<NavItem, 'permission'>;

const NAV: NavItem[] = [
  {
    label: 'Dashboard',
    description: 'Overview metrics',
    icon: 'ri-dashboard-3-line',
    to: '/admin',
    permission: 'metrics.view',
  },
  {
    label: 'Users',
    description: 'Accounts & access',
    icon: 'ri-group-line',
    to: '/admin/users',
    permission: 'users.manage',
  },
  {
    label: 'Reports',
    description: 'Moderation queue',
    icon: 'ri-flag-2-line',
    to: '/admin/reports',
    permission: 'reports.moderate',
  },
  {
    label: 'Support',
    description: 'Tickets & replies',
    icon: 'ri-customer-service-2-line',
    to: '/admin/support',
    permission: 'support.manage',
  },
  {
    label: 'KYC',
    description: 'Identity review',
    icon: 'ri-shield-check-line',
    to: '/admin/kyc',
    permission: 'kyc.review',
  },
  {
    label: 'Refunds',
    description: 'Payments & reconciliation',
    icon: 'ri-refund-2-line',
    to: '/admin/refunds',
    permission: 'refunds.manage',
  },
  {
    label: 'Listings',
    description: 'Marketplace oversight',
    icon: 'ri-store-2-line',
    to: '/admin/listings',
    permission: 'marketplace.manage',
  },
  {
    label: 'Rentals',
    description: 'Rental items & bookings',
    icon: 'ri-shirt-line',
    to: '/admin/rentals',
    permission: 'marketplace.manage',
  },
  {
    label: 'Dispatch',
    description: 'Delivery runs & riders',
    icon: 'ri-e-bike-2-line',
    to: '/admin/dispatch',
    permission: 'delivery.manage',
  },
  {
    label: 'Riders',
    description: 'Rider roster',
    icon: 'ri-motorbike-line',
    to: '/admin/riders',
    permission: 'delivery.manage',
  },
  {
    label: 'Disputes',
    description: 'Order disputes',
    icon: 'ri-scales-3-line',
    to: '/admin/disputes',
    permission: 'disputes.resolve',
  },
];

// Configuration & tooling sections sit behind one "System" entry, last in the
// list, shown when the operator may open at least one of them.
const SYSTEM_ITEM: NavLink = {
  label: 'System',
  description: 'Configuration & tools',
  icon: 'ri-settings-3-line',
  to: ADMIN_SYSTEM_PATH,
};

const nav = computed<NavLink[]>(() => {
  const items: NavLink[] = NAV.filter((item) => admin.can(item.permission));

  if (visibleSystemSections(admin.can).length) {
    items.push(SYSTEM_ITEM);
  }

  return items;
});

function isActive(to: string): boolean {
  if (to === '/admin') {
    return route.path === '/admin';
  }

  if (to === ADMIN_SYSTEM_PATH) {
    return isSystemPath(route.path);
  }

  return route.path === to || route.path.startsWith(`${to}/`);
}

async function signOut() {
  admin.reset();
  await router.push('/logout');
}
</script>

<template>
  <div v-if="!isDesktop" class="min-h-screen bg-warm text-ink-1">
    <header
      class="sticky top-0 z-20 bg-navy-1 text-white flex items-center gap-3 px-4 pb-3 pt-[max(12px,env(safe-area-inset-top))]"
    >
      <button
        class="w-9 h-9 grid place-items-center rounded-full bg-white/10"
        aria-label="Back"
        @click="leave"
      >
        <i class="ri-arrow-left-line text-lg" />
      </button>
      <div class="font-display text-lg font-bold">
        I<span class="text-gold">TT</span>A
        <span class="text-[10px] tracking-widest text-white/50 ml-1 align-middle">ADMIN</span>
      </div>
    </header>

    <main v-if="isDashboard && admin.canViewDashboard" class="pb-[env(safe-area-inset-bottom)]">
      <RouterView />
    </main>
    <div v-else class="grid place-items-center px-8 py-24 text-center">
      <div>
        <div class="font-display text-2xl font-bold text-navy-1">Desktop only</div>
        <p class="text-sm text-ink-3 mt-2">
          Only the dashboard is available on mobile. Open this page on a larger screen.
        </p>
        <RouterLink
          v-if="admin.canViewDashboard"
          to="/admin"
          class="inline-block mt-4 text-sm font-bold text-navy-1 underline"
        >
          Go to the dashboard
        </RouterLink>
      </div>
    </div>
  </div>

  <div v-else class="min-h-screen bg-warm text-ink-1">
    <!-- Fixed sidebar (does not scroll with the page); content is offset by its width. -->
    <aside class="fixed inset-y-0 left-0 w-64 bg-navy-1 text-white flex flex-col z-20">
      <div class="px-5 py-5 border-b border-white/10 shrink-0">
        <div class="font-display text-xl font-bold">
          I<span class="text-gold">TT</span>A
          <span class="text-[10px] tracking-widest text-white/50 ml-1 align-middle">ADMIN</span>
        </div>
      </div>
      <!-- Only the nav list scrolls if it overflows; the shell itself stays put. -->
      <nav class="flex-1 min-h-0 overflow-y-auto px-3 py-4 space-y-1">
        <RouterLink
          v-for="item in nav"
          :key="item.to"
          :to="item.to"
          :class="[
            'flex items-start gap-3 px-3 py-2.5 rounded-xl transition-colors',
            isActive(item.to)
              ? 'bg-gold text-navy-1'
              : 'text-white/75 hover:bg-white/10 hover:text-white',
          ]"
        >
          <i :class="[item.icon, 'text-lg leading-5 mt-0.5 shrink-0']" />
          <span class="min-w-0">
            <span class="block text-sm font-bold leading-tight">{{ item.label }}</span>
            <span
              class="block text-[11px] leading-tight truncate"
              :class="isActive(item.to) ? 'text-navy-1/70' : 'text-white/45'"
            >
              {{ item.description }}
            </span>
          </span>
        </RouterLink>
      </nav>
      <div class="px-5 py-4 border-t border-white/10 text-xs text-white/50 shrink-0">
        <div class="truncate">{{ auth.user?.name }}</div>
        <button
          class="mt-2 text-gold hover:underline inline-flex items-center gap-1"
          @click="signOut"
        >
          <i class="ri-logout-box-r-line" /> Sign out
        </button>
      </div>
    </aside>

    <main class="ml-64 min-h-screen min-w-0">
      <RouterView />
    </main>
  </div>
</template>
