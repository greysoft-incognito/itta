<script setup lang="ts">
import { useRouter, RouterLink } from 'vue-router';
import BackButton from '@/components/layout/BackButton.vue';
import AppAvatar from '@/components/ui/AppAvatar.vue';
import { useAuthStore } from '@/stores/auth';

const router = useRouter();
const auth = useAuthStore();

async function logout() {
  await auth.logout();
  await router.replace('/auth/login');
}

const rows = [
  { icon: 'user', label: 'Account &amp; security', sub: 'Email, password, 2FA', to: '/settings/account' },
  { icon: 'bell', label: 'Notifications', sub: 'What you get pinged about', to: '/settings/notifications' },
  { icon: 'sparkle', label: 'Itta Plus / Pro', sub: 'Subscription &amp; billing', to: '/settings/subscription' },
  { icon: 'globe', label: 'Region &amp; currency', sub: 'Nigeria · NGN', to: '/settings/region' },
  { icon: 'shield', label: 'Privacy &amp; data', sub: 'Profile visibility, data export', to: '/settings/privacy' },
  { icon: 'info', label: 'About Itta', sub: 'Terms, help, version', to: '/settings/about' },
];
</script>

<template>
  <section class="sticky top-0 z-50 bg-cream/95 backdrop-blur-md border-b border-line px-5 pt-3.5 pb-3 flex items-center justify-between">
    <BackButton :fallback="auth.dashboardPath()" />
    <h1 class="text-base font-bold text-ink-1">Settings</h1>
    <span class="w-9 h-9" />
  </section>

  <!-- User strip -->
  <section v-if="auth.user" class="px-5 py-4 flex items-center gap-3 border-b border-line">
    <AppAvatar :name="auth.user.name" size="md" tone="navy" />
    <div class="min-w-0 flex-1">
      <div class="text-sm font-bold text-ink-1 truncate">{{ auth.user.name }}</div>
      <div class="text-[11px] text-ink-3 truncate">
        {{ auth.user.email }} · {{ auth.role === 'sewee' ? 'Sewee' : 'Fashioner' }}
      </div>
    </div>
  </section>

  <!-- Rows -->
  <nav class="px-5 py-3 grid gap-2">
    <RouterLink
      v-for="row in rows"
      :key="row.to"
      :to="row.to"
      class="bg-white border border-line rounded-card px-4 py-3.5 flex items-center gap-3 hover:border-gold transition-colors"
    >
      <span class="w-9 h-9 rounded-[12px] bg-warm grid place-items-center flex-shrink-0">
        <svg viewBox="0 0 24 24" class="w-4 h-4 stroke-navy-1 fill-none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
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
            <path d="M12 2a15.3 15.3 0 014 10 15.3 15.3 0 01-4 10 15.3 15.3 0 01-4-10 15.3 15.3 0 014-10z" />
          </template>
          <template v-else-if="row.icon === 'shield'">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
          </template>
          <template v-else>
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="16" x2="12" y2="12" />
            <line x1="12" y1="8" x2="12.01" y2="8" />
          </template>
        </svg>
      </span>
      <div class="flex-1 min-w-0">
        <div class="text-sm font-bold text-ink-1">{{ row.label }}</div>
        <div class="text-[11px] text-ink-3 mt-0.5">{{ row.sub }}</div>
      </div>
      <span class="text-lg text-ink-3">›</span>
    </RouterLink>
  </nav>

  <!-- Logout -->
  <section class="px-5 mt-4 pb-8">
    <button
      type="button"
      class="w-full text-left px-4 py-3.5 rounded-card bg-white border border-line text-coral text-sm font-bold hover:border-coral transition-colors"
      @click="logout"
    >
      Log out
    </button>
    <div class="text-center text-[10px] text-ink-3 mt-4">Itta v0.1.0 · Mock build</div>
  </section>
</template>
