<script setup lang="ts">
import { computed, ref } from 'vue';
import { RouterLink, useRoute } from 'vue-router';
import AdminProfileMenu from '@/components/admin/AdminProfileMenu.vue';
import { useAdminStore } from '@/stores/admin';
import TIcon, { type TIconName } from '@/components/tailor/icons/TIcon.vue';
import { markTabNav } from '@/components/tailor/tailorShell';

// Tailor-owned bottom nav, the tailor shell runs entirely on the tui
// design language (DESIGN_SYSTEM.md §3.4), never the shared itta-* chrome.
// Tabs are fixed here: the tailor app has exactly these five roots.
const TABS: { label: string; to: string; icon: TIconName }[] = [
  { label: 'Home', to: '/tailor', icon: 'home' },
  { label: 'Requests', to: '/tailor/requests', icon: 'inbox' },
  { label: 'Jobs', to: '/tailor/jobs', icon: 'scissors' },
  { label: 'Listings', to: '/tailor/listings', icon: 'hanger' },
  { label: 'Profile', to: '/tailor/profile', icon: 'user' },
];

const route = useRoute();

// Longest-prefix match wins; the '/tailor' root only matches exactly,
// otherwise it would light up on every nested tailor route.
const activeTo = computed<string | null>(() => {
  let best: string | null = null;
  let bestLen = -1;
  for (const t of TABS) {
    let len = -1;
    if (route.path === t.to) len = t.to.length;
    else if (t.to !== '/tailor' && route.path.startsWith(t.to + '/')) len = t.to.length;
    if (len > bestLen) {
      best = t.to;
      bestLen = len;
    }
  }
  return best;
});

// Flag tab taps for the layout's parent/pushed classifier. Re-tapping the
// current tab aborts as a duplicate navigation, so don't mark those, a
// lingering flag would misclassify the NEXT navigation.
function onTab(to: string) {
  if (to !== route.path) markTabNav();
}

const PROFILE_TAB = '/tailor/profile';

const admin = useAdminStore();
const menuOpen = ref(false);
</script>

<template>
  <!-- Teleport to body so a transformed ancestor (drawer push wrappers)
       can't become the containing block for this fixed nav, same
       rationale as the shared BottomNav. -->
  <Teleport to="body">
    <nav class="tui-nav" aria-label="Tailor navigation">
      <template v-for="t in TABS" :key="t.to">
        <button
          v-if="t.to === PROFILE_TAB && admin.canViewDashboard"
          type="button"
          :class="['tui-tab', (activeTo === t.to || menuOpen) && 'on']"
          @click="menuOpen = true"
        >
          <span class="tui-tab-pill">
            <TIcon :name="t.icon" :size="22" :stroke-width="activeTo === t.to ? 2 : 1.75" />
          </span>
          <span class="tui-tab-label">{{ t.label }}</span>
        </button>
        <RouterLink
          v-else
          :to="t.to"
          :class="['tui-tab', activeTo === t.to && 'on']"
          @click="onTab(t.to)"
        >
          <span class="tui-tab-pill">
            <TIcon :name="t.icon" :size="22" :stroke-width="activeTo === t.to ? 2 : 1.75" />
          </span>
          <span class="tui-tab-label">{{ t.label }}</span>
        </RouterLink>
      </template>
    </nav>
    <AdminProfileMenu v-if="admin.canViewDashboard" v-model="menuOpen" :profile-to="PROFILE_TAB" />
  </Teleport>
</template>
