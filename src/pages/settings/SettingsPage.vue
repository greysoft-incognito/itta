<script setup lang="ts">
import { computed } from 'vue';
import { RouterLink } from 'vue-router';
import TopBar from '@/components/layout/TopBar.vue';
import AppAvatar from '@/components/ui/AppAvatar.vue';
import AppLogo from '@/components/ui/AppLogo.vue';
import { useAuthStore } from '@/stores/auth';
import type { UserRole } from '@/types/domain';

const auth = useAuthStore();
const APP_VERSION = 'v0.1.0';

type SettingsGroup = 'account' | 'payments' | 'preferences' | 'about';

interface SettingsRow {
  icon: string;
  label: string;
  sub: string;
  to: string;
  group: SettingsGroup;
  /** Roles this row applies to. Omitted = visible to everyone. */
  roles?: UserRole[];
}

// Grouped settings menu. The curator role (internal team, admin-provisioned)
// doesn't transact, can't link a second account, has no KYC tier or
// subscription, the whole `payments` group falls away for them, which is
// why groups are rendered only when non-empty.
const GROUP_ORDER: SettingsGroup[] = ['account', 'payments', 'preferences', 'about'];
const GROUP_LABELS: Record<SettingsGroup, string> = {
  account: 'Account',
  payments: 'Payments & subscription',
  preferences: 'Preferences',
  about: 'About',
};

const ROWS: SettingsRow[] = [
  // ── Account ──────────────────────────────────────────────────────────
  {
    icon: 'pencil',
    label: 'Profile',
    sub: 'Name, avatar, bio, specialisations',
    to: '/settings/profile',
    group: 'account',
  },
  {
    icon: 'user',
    label: 'Account & security',
    sub: 'Email, password, 2FA',
    to: '/settings/account',
    group: 'account',
  },
  {
    icon: 'switch',
    label: 'Linked accounts',
    sub: 'Switch between Client, Tailor, Seller',
    to: '/settings/accounts',
    group: 'account',
    roles: ['client', 'tailor', 'seller'],
  },
  {
    icon: 'check',
    label: 'Verification (KYC)',
    sub: 'Verify your identity to unlock more',
    to: '/settings/verification',
    group: 'account',
    roles: ['client', 'tailor', 'seller'],
  },
  // ── Payments & subscription ──────────────────────────────────────────
  {
    icon: 'card',
    label: 'Payment methods',
    sub: 'Saved cards for faster checkout',
    to: '/settings/payment-methods',
    group: 'payments',
    roles: ['client', 'tailor', 'seller'],
  },
  {
    icon: 'bag',
    label: 'My purchases',
    sub: 'Marketplace orders & payment',
    to: '/purchases',
    group: 'payments',
    roles: ['client', 'tailor', 'seller'],
  },
  {
    icon: 'sparkle',
    label: 'Plans',
    sub: 'Your plan, upgrades & billing',
    to: '/settings/subscription',
    group: 'payments',
    roles: ['client', 'tailor', 'seller'],
  },
  // ── Preferences ──────────────────────────────────────────────────────
  {
    icon: 'bell',
    label: 'Notifications',
    sub: 'What you get pinged about',
    to: '/settings/notifications',
    group: 'preferences',
  },
  {
    icon: 'globe',
    label: 'Region & currency',
    sub: 'Nigeria · NGN',
    to: '/settings/region',
    group: 'preferences',
  },
  {
    icon: 'shield',
    label: 'Privacy & data',
    sub: 'Profile visibility, data export',
    to: '/settings/privacy',
    group: 'preferences',
  },
  // ── About ────────────────────────────────────────────────────────────
  {
    icon: 'info',
    label: 'About Itta',
    sub: 'Terms, help, version',
    to: '/settings/about',
    group: 'about',
  },
];

// Groups with their role-filtered rows, empties dropped.
const groupedRows = computed(() =>
  GROUP_ORDER.map((group) => ({
    group,
    label: GROUP_LABELS[group],
    rows: ROWS.filter(
      (r) => r.group === group && (!r.roles || (auth.role && r.roles.includes(auth.role))),
    ),
  })).filter((g) => g.rows.length > 0),
);

const roleLabel = computed(() => {
  if (auth.role === 'client') return 'Client';
  if (auth.role === 'tailor') return 'Tailor';
  if (auth.role === 'seller') return 'Seller';
  if (auth.role === 'curator') return 'Curator';
  return '';
});
</script>

<template>
  <TopBar title="Settings" :back-fallback="auth.dashboardPath()" />

  <!-- User strip -->
  <section v-if="auth.user" class="page-section px-5 py-4 flex items-center gap-3">
    <AppAvatar :name="auth.user.name" :src="auth.user.avatarUrl" size="md" tone="navy" />
    <div class="min-w-0 flex-1">
      <div class="text-sm font-bold text-cui-ink truncate">{{ auth.user.name }}</div>
      <div class="text-[11px] text-cui-mute truncate">{{ auth.user.email }} · {{ roleLabel }}</div>
    </div>
  </section>

  <!-- Grouped categories. Each group is a white card with a heading; the
       grey body backdrop shows through the section gaps between them. -->
  <section v-for="grp in groupedRows" :key="grp.group" class="page-section">
    <h2 class="px-5 pt-4 pb-1.5 text-xs font-semibold text-cui-mute tracking-wide">
      {{ grp.label }}
    </h2>
    <nav class="fade-divide-y">
      <RouterLink
        v-for="row in grp.rows"
        :key="row.to"
        :to="row.to"
        class="px-5 py-3.5 flex items-center gap-3 hover:bg-cui-panel transition-colors"
      >
        <span class="w-9 h-9 grid place-items-center flex-shrink-0 text-cui-body">
          <svg
            viewBox="0 0 24 24"
            class="w-4 h-4 stroke-current fill-none"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <template v-if="row.icon === 'user'">
              <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" />
              <circle cx="12" cy="7" r="4" />
            </template>
            <template v-else-if="row.icon === 'bell'">
              <path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9" />
              <path d="M13.73 21a2 2 0 01-3.46 0" />
            </template>
            <template v-else-if="row.icon === 'sparkle'">
              <polygon points="12 2 15 9 22 10 17 15 18 22 12 19 6 22 7 15 2 10 9 9 12 2" />
            </template>
            <template v-else-if="row.icon === 'globe'">
              <circle cx="12" cy="12" r="10" />
              <line x1="2" y1="12" x2="22" y2="12" />
              <path
                d="M12 2a15.3 15.3 0 014 10 15.3 15.3 0 01-4 10 15.3 15.3 0 01-4-10 15.3 15.3 0 014-10z"
              />
            </template>
            <template v-else-if="row.icon === 'shield'">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
            </template>
            <template v-else-if="row.icon === 'pencil'">
              <path d="M12 20h9" />
              <path d="M16.5 3.5a2.121 2.121 0 113 3L7 19l-4 1 1-4z" />
            </template>
            <template v-else-if="row.icon === 'switch'">
              <polyline points="17 1 21 5 17 9" />
              <path d="M3 11V9a4 4 0 014-4h14" />
              <polyline points="7 23 3 19 7 15" />
              <path d="M21 13v2a4 4 0 01-4 4H3" />
            </template>
            <template v-else-if="row.icon === 'check'">
              <path d="M22 11.08V12a10 10 0 11-5.93-9.14" />
              <polyline points="22 4 12 14.01 9 11.01" />
            </template>
            <template v-else-if="row.icon === 'card'">
              <rect x="2" y="6" width="20" height="13" rx="2" />
              <line x1="2" y1="11" x2="22" y2="11" />
              <line x1="6" y1="15" x2="10" y2="15" />
            </template>
            <template v-else-if="row.icon === 'bag'">
              <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z" />
              <line x1="3" y1="6" x2="21" y2="6" />
              <path d="M16 10a4 4 0 01-8 0" />
            </template>
            <template v-else>
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="16" x2="12" y2="12" />
              <line x1="12" y1="8" x2="12.01" y2="8" />
            </template>
          </svg>
        </span>
        <div class="flex-1 min-w-0">
          <div class="text-sm font-bold text-cui-ink">{{ row.label }}</div>
          <div class="text-[11px] text-cui-mute mt-0.5">{{ row.sub }}</div>
        </div>
        <svg
          viewBox="0 0 24 24"
          class="w-4 h-4 stroke-cui-mute fill-none shrink-0"
          stroke-width="2.5"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <polyline points="9 18 15 12 9 6" />
        </svg>
      </RouterLink>
    </nav>
  </section>

  <!-- Sign-out + footer. No white surface, this block sits on the grey
       body backdrop so it reads as a distinct closing zone, set apart
       from the grouped white cards above. -->
  <section class="pt-8 pb-12 flex flex-col items-center gap-5">
    <RouterLink
      class="w-[80%] py-2.5 rounded-btn text-center bg-cui-err text-white text-sm font-bold hover:bg-cui-err/90 transition-colors"
      :to="{ name: 'logout' }"
    >
      Sign out
    </RouterLink>
    <AppLogo tone="dark" :height="40" />
    <div class="text-[10px] text-cui-mute text-center leading-relaxed">
      <div>{{ APP_VERSION }}</div>
      <div class="mt-0.5">2025–2026 Itta.ng</div>
      <div class="text-[9px] text-cui-mute/80 mt-0.5">All rights reserved</div>
    </div>
  </section>
</template>
