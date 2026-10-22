<script setup lang="ts">
// Admin shell: desktop-only, permission-aware sidebar + routed content. The
// hard security boundary is the backend host gate (/admin/* 404s off-host); this
// layout adds the desktop gate and shows only the nav the operator may use.
import { computed, onMounted, onUnmounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useAdminStore } from '@/stores/admin';
import { useAuthStore } from '@/stores/auth';

const admin = useAdminStore();
const auth = useAuthStore();
const route = useRoute();
const router = useRouter();

// Desktop-only gate (admin isn't built for mobile/tablet).
const width = ref(window.innerWidth);
const onResize = () => (width.value = window.innerWidth);
onMounted(() => window.addEventListener('resize', onResize));
onUnmounted(() => window.removeEventListener('resize', onResize));
const isDesktop = computed(() => width.value >= 1024);

interface NavItem {
  label: string;
  description: string;
  icon: string;
  to: string;
  permission: string;
}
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
    label: 'Carousel',
    description: 'Home hero slides',
    icon: 'ri-slideshow-3-line',
    to: '/admin/carousel',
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
  {
    label: 'Plans',
    description: 'Subscriptions & pricing',
    icon: 'ri-price-tag-3-line',
    to: '/admin/plans',
    permission: 'plans.manage',
  },
  {
    label: 'Coin ledger',
    description: 'Manual adjustments',
    icon: 'ri-coin-line',
    to: '/admin/ledger',
    permission: 'gamification.adjust',
  },
  {
    label: 'Maintenance',
    description: 'Scheduled sweeps',
    icon: 'ri-tools-line',
    to: '/admin/maintenance',
    permission: 'maintenance.run',
  },
  {
    label: 'Access',
    description: 'Roles & permissions',
    icon: 'ri-key-2-line',
    to: '/admin/access',
    permission: 'admin.manage',
  },
  {
    label: 'Audit',
    description: 'Action history',
    icon: 'ri-file-list-3-line',
    to: '/admin/audit',
    permission: 'audit.view',
  },
];
const nav = computed(() => NAV.filter((item) => admin.can(item.permission)));

function isActive(to: string): boolean {
  return to === '/admin' ? route.path === '/admin' : route.path.startsWith(to);
}

async function signOut() {
  admin.reset();
  await router.push('/logout');
}
</script>

<template>
  <div v-if="!isDesktop" class="min-h-screen grid place-items-center bg-warm px-8 text-center">
    <div>
      <div class="font-display text-2xl font-bold text-navy-1">Admin is desktop-only</div>
      <p class="text-sm text-ink-3 mt-2">Open the admin dashboard on a larger screen.</p>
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
