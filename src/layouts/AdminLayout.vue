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
  to: string;
  permission: string;
}
const NAV: NavItem[] = [
  { label: 'Dashboard', to: '/admin', permission: 'metrics.view' },
  { label: 'Users', to: '/admin/users', permission: 'users.manage' },
  { label: 'Reports', to: '/admin/reports', permission: 'reports.moderate' },
  { label: 'Support', to: '/admin/support', permission: 'support.manage' },
  { label: 'KYC', to: '/admin/kyc', permission: 'kyc.review' },
  { label: 'Refunds', to: '/admin/refunds', permission: 'refunds.manage' },
  { label: 'Listings', to: '/admin/listings', permission: 'marketplace.manage' },
  { label: 'Disputes', to: '/admin/disputes', permission: 'disputes.resolve' },
  { label: 'Coin ledger', to: '/admin/ledger', permission: 'gamification.adjust' },
  { label: 'Maintenance', to: '/admin/maintenance', permission: 'maintenance.run' },
  { label: 'Access', to: '/admin/access', permission: 'admin.manage' },
  { label: 'Audit', to: '/admin/audit', permission: 'audit.view' },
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
      <div class="font-display text-2xl font-extrabold text-navy-1">Admin is desktop-only</div>
      <p class="text-sm text-ink-3 mt-2">Open the admin dashboard on a larger screen.</p>
    </div>
  </div>

  <div v-else class="min-h-screen flex bg-warm text-ink-1">
    <aside class="w-60 shrink-0 bg-navy-1 text-white flex flex-col">
      <div class="px-5 py-5 border-b border-white/10">
        <div class="font-display text-xl font-extrabold">
          I<span class="text-gold">TT</span>A
          <span class="text-[10px] tracking-widest text-white/50 ml-1 align-middle">ADMIN</span>
        </div>
      </div>
      <nav class="flex-1 px-3 py-4 space-y-1">
        <RouterLink
          v-for="item in nav"
          :key="item.to"
          :to="item.to"
          :class="[
            'block px-3 py-2 rounded-lg text-sm font-semibold transition-colors',
            isActive(item.to) ? 'bg-gold text-navy-1' : 'text-white/70 hover:bg-white/10 hover:text-white',
          ]"
        >
          {{ item.label }}
        </RouterLink>
      </nav>
      <div class="px-5 py-4 border-t border-white/10 text-xs text-white/50">
        <div class="truncate">{{ auth.user?.name }}</div>
        <button class="mt-2 text-gold hover:underline" @click="signOut">Sign out</button>
      </div>
    </aside>

    <main class="flex-1 min-w-0 overflow-y-auto">
      <RouterView />
    </main>
  </div>
</template>
