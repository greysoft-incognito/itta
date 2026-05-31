<script setup lang="ts">
import HeroDecor from '@/components/layout/HeroDecor.vue';
import { computed, onMounted } from 'vue';
import { useRouter, RouterLink } from 'vue-router';
import AppAvatar from '@/components/ui/AppAvatar.vue';
import { useAuthStore } from '@/stores/auth';
import { useMeasurementsStore } from '@/stores/measurements';
import { useWishlistStore } from '@/stores/wishlist';
import { completionPercent } from '@/data/measurements-mock';

const router = useRouter();
const auth = useAuthStore();
const measurements = useMeasurementsStore();
const wishlist = useWishlistStore();

const followerCount = computed(() => auth.user?.followerCount ?? 0);
const followingCount = computed(() => wishlist.followingCount);

onMounted(() => {
  void measurements.load();
});

const defaultProfile = computed(() => measurements.defaultProfile);
const defaultPct = computed(() => (defaultProfile.value ? completionPercent(defaultProfile.value) : 0));

async function logout() {
  await auth.logout();
  await router.replace('/auth/login');
}
</script>

<template>
  <!-- Hero header -->
  <section
    class="relative overflow-hidden text-white px-5 pt-12 pb-6"
    style="background: linear-gradient(155deg,#0D1B2A 0%,#1B2D45 55%,#2E4057 130%)"
  >
    <HeroDecor />
    <div class="relative z-10 flex items-center gap-3.5">
      <AppAvatar :name="auth.user?.name ?? 'You'" size="lg" tone="gold" />
      <div class="min-w-0 flex-1">
        <div class="font-display text-xl truncate">{{ auth.user?.name ?? 'Sewee' }}</div>
        <div class="text-xs text-white/60 truncate">{{ auth.user?.email }}</div>
        <div v-if="auth.user?.fashionId" class="text-[10px] text-gold/80 font-bold tracking-wider mt-0.5">
          {{ auth.user.fashionId }}
        </div>
      </div>
    </div>

    <!-- Follow stats -->
    <div class="relative z-10 mt-4 grid grid-cols-2 bg-white/[0.06] border border-white/10 rounded-xl p-3">
      <div class="text-center">
        <div class="text-base font-extrabold font-display">{{ followerCount }}</div>
        <div class="text-[8.5px] text-white/45 font-semibold tracking-wider">FOLLOWERS</div>
      </div>
      <div class="text-center border-l border-white/10">
        <div class="text-base font-extrabold font-display">{{ followingCount }}</div>
        <div class="text-[8.5px] text-white/45 font-semibold tracking-wider">FOLLOWING</div>
      </div>
    </div>
  </section>

  <!-- Measurement spotlight -->
  <section class="px-5 -mt-4 mb-4 relative z-10">
    <RouterLink
      :to="defaultProfile ? `/sewee/profile/measurements/${defaultProfile.id}` : '/sewee/profile/measurements'"
      class="block bg-white border border-line rounded-card p-4 shadow-card cursor-pointer transition-colors hover:border-gold"
    >
      <header class="flex items-center justify-between mb-2.5">
        <div class="flex items-center gap-2.5">
          <div class="w-10 h-10 rounded-[14px] bg-gold-light grid place-items-center">
            <svg viewBox="0 0 24 24" class="w-5 h-5 stroke-gold-dark fill-none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" />
              <circle cx="12" cy="7" r="4" />
            </svg>
          </div>
          <div>
            <div class="text-sm font-bold text-ink-1">Measurement profile</div>
            <div class="text-[11px] text-ink-3 mt-0.5">
              {{ defaultProfile ? defaultProfile.label : 'Not set up yet' }}
            </div>
          </div>
        </div>
        <span class="text-lg text-ink-3">›</span>
      </header>
      <div v-if="defaultProfile" class="h-1 bg-warm rounded-full overflow-hidden mb-2">
        <div
          class="h-full transition-all"
          :class="defaultPct >= 100 ? 'bg-teal' : 'bg-gold'"
          :style="{ width: `${defaultPct}%` }"
        />
      </div>
      <div class="text-[11px] text-ink-3">
        <template v-if="defaultProfile">
          {{ defaultPct }}% complete — auto-attached to every sew request
        </template>
        <template v-else>
          Tap to create your first profile. It's attached to every sew request automatically.
        </template>
      </div>
    </RouterLink>
  </section>

  <!-- Section links -->
  <nav class="px-5 grid gap-2">
    <RouterLink to="/sewee/profile/measurements" class="link-row">
      <span class="link-icon bg-teal-light">
        <svg viewBox="0 0 24 24" class="w-4 h-4 stroke-teal fill-none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <rect x="3" y="9" width="18" height="6" rx="1" />
          <line x1="7" y1="11" x2="7" y2="13" />
          <line x1="11" y1="11" x2="11" y2="13" />
          <line x1="15" y1="11" x2="15" y2="13" />
        </svg>
      </span>
      <span class="link-text">
        <span class="link-title">All measurement profiles</span>
        <span class="link-sub">Manage profiles, switch defaults</span>
      </span>
      <span class="link-arrow">›</span>
    </RouterLink>

    <RouterLink to="/sewee/orders" class="link-row">
      <span class="link-icon bg-gold-light">
        <svg viewBox="0 0 24 24" class="w-4 h-4 stroke-gold-dark fill-none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <rect x="3" y="3" width="18" height="18" rx="2" />
          <path d="M3 9h18M9 21V9" />
        </svg>
      </span>
      <span class="link-text">
        <span class="link-title">My orders</span>
        <span class="link-sub">Active &amp; completed</span>
      </span>
      <span class="link-arrow">›</span>
    </RouterLink>

    <RouterLink to="/sewee/wishlist" class="link-row">
      <span class="link-icon bg-coral-light">
        <svg viewBox="0 0 24 24" class="w-4 h-4 stroke-coral fill-none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z" />
        </svg>
      </span>
      <span class="link-text">
        <span class="link-title">Wishlist</span>
        <span class="link-sub">Saved designs, fabrics, fashioners</span>
      </span>
      <span class="link-arrow">›</span>
    </RouterLink>

    <RouterLink to="/sewee/posts" class="link-row">
      <span class="link-icon bg-coral-light">
        <svg viewBox="0 0 24 24" class="w-4 h-4 stroke-coral fill-none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" />
        </svg>
      </span>
      <span class="link-text">
        <span class="link-title">My sew posts</span>
        <span class="link-sub">Public posts &amp; bids</span>
      </span>
      <span class="link-arrow">›</span>
    </RouterLink>

    <RouterLink to="/sewee/notifications" class="link-row">
      <span class="link-icon bg-warm">
        <svg viewBox="0 0 24 24" class="w-4 h-4 stroke-navy-1 fill-none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 01-3.46 0" />
        </svg>
      </span>
      <span class="link-text">
        <span class="link-title">Notifications</span>
        <span class="link-sub">Order updates &amp; bid alerts</span>
      </span>
      <span class="link-arrow">›</span>
    </RouterLink>

    <RouterLink to="/settings" class="link-row">
      <span class="link-icon bg-warm">
        <svg viewBox="0 0 24 24" class="w-4 h-4 stroke-navy-1 fill-none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 11-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 11-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 11-2.83-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 110-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 112.83-2.83l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 114 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 112.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9a1.65 1.65 0 001.51 1H21a2 2 0 110 4h-.09a1.65 1.65 0 00-1.51 1z" />
        </svg>
      </span>
      <span class="link-text">
        <span class="link-title">Settings</span>
        <span class="link-sub">Account, subscription, privacy</span>
      </span>
      <span class="link-arrow">›</span>
    </RouterLink>
  </nav>

  <!-- Logout -->
  <div class="px-5 mt-6">
    <button
      type="button"
      class="w-full text-left px-4 py-3.5 rounded-card bg-white border border-line text-coral text-sm font-bold hover:border-coral transition-colors"
      @click="logout"
    >
      Log out
    </button>
  </div>
</template>

<style scoped>
.link-row {
  @apply flex items-center gap-3 px-4 py-3.5 bg-white border border-line rounded-card text-ink-1 hover:border-gold transition-colors;
}
.link-icon {
  @apply w-9 h-9 rounded-[12px] grid place-items-center flex-shrink-0;
}
.link-text {
  @apply flex flex-col flex-1 min-w-0;
}
.link-title {
  @apply text-sm font-bold;
}
.link-sub {
  @apply text-[11px] text-ink-3 mt-0.5;
}
.link-arrow {
  @apply text-lg text-ink-3;
}
</style>
