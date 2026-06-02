<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { RouterLink, useRouter } from 'vue-router';
import HomeHeroCarousel from '@/components/ui/HomeHeroCarousel.vue';
import AppLogo from '@/components/ui/AppLogo.vue';
import FashionerCard from '@/components/domain/FashionerCard.vue';
import DesignCard from '@/components/domain/DesignCard.vue';
import FabricMiniCard from '@/components/domain/FabricMiniCard.vue';
import SewPostCard from '@/components/domain/SewPostCard.vue';
import {
  mockFashioners,
  mockTrendingDesigns,
  mockFabrics,
  mockSewPosts,
  mockHeroSlides,
  mockQuickCategories,
} from '@/data/mock';
import { activityApi } from '@/services/api/activity';
import { useWishlistStore } from '@/stores/wishlist';
import { useUiStore } from '@/stores/ui';
import { useGamificationStore } from '@/stores/gamification';
import { filterDiscoverable, rankFashioners } from '@/utils/discovery';
import { formatTimeAgo } from '@/utils/format';
import type { ActivityEvent } from '@/types/domain';

const router = useRouter();
const wishlist = useWishlistStore();
const ui = useUiStore();
const game = useGamificationStore();

const recentActivity = ref<ActivityEvent[]>([]);
onMounted(async () => {
  recentActivity.value = await activityApi.list(1);
});

const latestActivity = computed<ActivityEvent | null>(() => recentActivity.value[0] ?? null);

// Flash sale countdown
const flashLabel = ref('11:42');
let timer: ReturnType<typeof setInterval> | null = null;
let flashSec = 42_120;
onMounted(() => {
  timer = setInterval(() => {
    flashSec = flashSec > 0 ? flashSec - 1 : 43_200;
    const h = Math.floor(flashSec / 3600);
    const m = Math.floor((flashSec % 3600) / 60);
    flashLabel.value = `${h}:${String(m).padStart(2, '0')}`;
  }, 1000);
});
onBeforeUnmount(() => {
  if (timer) clearInterval(timer);
});

function goToFashioner(id: string) {
  void router.push(`/fashioners/${id}`);
}
function goToDesign(id: string) {
  void router.push(`/designs/${id}`);
}
function goToFabric(id: string) {
  void router.push(`/marketplace/${id}`);
}
function goToPost(id: string) {
  void router.push(`/sewee/posts/${id}`);
}
function goToSearch() {
  void router.push('/search');
}
function toggleBookmark(id: string) {
  const wasSaved = wishlist.hasDesign(id);
  wishlist.toggleDesign(id);
  ui.toast(wasSaved ? 'Removed from wishlist' : 'Saved to wishlist', 'success');
}

const designsWithBookmark = computed(() =>
  mockTrendingDesigns.map((d) => ({ ...d, bookmarked: wishlist.hasDesign(d.id) })),
);

const topFashioners = computed(() => rankFashioners(filterDiscoverable(mockFashioners)));
</script>

<template>
  <!-- Header (scrolls away) -->
  <header
    class="px-5 pb-2.5 flex items-center justify-between bg-cream"
    style="padding-top: max(0.75rem, env(safe-area-inset-top))"
  >
    <AppLogo tone="dark" :height="32" />
    <RouterLink
      to="/sewee/notifications"
      class="relative w-9 h-9 rounded-full bg-warm grid place-items-center hover:bg-gold-light"
      aria-label="Notifications"
    >
      <svg
        viewBox="0 0 24 24"
        class="w-4 h-4 stroke-navy-1 fill-none"
        stroke-width="2"
        stroke-linecap="round"
      >
        <path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9" />
        <path d="M13.73 21a2 2 0 01-3.46 0" />
      </svg>
      <span class="absolute top-1 right-1 w-2 h-2 rounded-full bg-coral border-2 border-cream" />
    </RouterLink>
  </header>

  <!-- Search bar — snaps at top once you scroll past the header -->
  <div class="sticky top-0 z-40 bg-cream pt-2 pb-3">
  <div
    class="mx-5 bg-warm border-[1.5px] border-line rounded-[14px] px-3.5 py-2.5 flex items-center gap-2.5 cursor-pointer transition-colors hover:border-gold hover:bg-gold-light"
    @click="goToSearch"
  >
    <svg viewBox="0 0 24 24" class="w-4 h-4 stroke-ink-3 fill-none" stroke-width="2">
      <circle cx="11" cy="11" r="8" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
    <span class="text-xs text-ink-3 flex-1">Search fashioners, designs, fabrics…</span>
    <span
      class="text-[9px] font-extrabold text-gold bg-gold/15 px-2 py-0.5 rounded-md tracking-wider"
      >FASHION ID</span
    >
  </div>
  </div>

  <!-- Hero carousel — swipeable, clickable, no arrows -->
  <HomeHeroCarousel :slides="mockHeroSlides" class="mb-3" />

  <!-- Quick nav row — Rewards, Orders, Wishlist, Measurements -->
  <div class="px-5 pb-4 grid grid-cols-4 gap-2">
    <RouterLink
      to="/rewards"
      class="home-nav-tile group"
      aria-label="Rewards"
    >
      <span class="home-nav-icon bg-gold-light text-gold-dark relative">
        <svg viewBox="0 0 24 24" class="w-5 h-5 stroke-current fill-none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="20 12 20 22 4 22 4 12" />
          <rect x="2" y="7" width="20" height="5" />
          <line x1="12" y1="22" x2="12" y2="7" />
          <path d="M12 7H7.5a2.5 2.5 0 010-5C11 2 12 7 12 7z" />
          <path d="M12 7h4.5a2.5 2.5 0 000-5C13 2 12 7 12 7z" />
        </svg>
        <span
          v-if="game.claimableCount > 0"
          class="absolute -top-1 -right-1 min-w-[16px] h-[16px] px-1 rounded-full bg-coral text-white text-[9px] font-extrabold grid place-items-center"
        >{{ game.claimableCount }}</span>
      </span>
      <span class="home-nav-label">Rewards</span>
    </RouterLink>
    <RouterLink to="/sewee/orders" class="home-nav-tile" aria-label="Orders">
      <span class="home-nav-icon bg-teal-light text-teal">
        <svg viewBox="0 0 24 24" class="w-5 h-5 stroke-current fill-none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z" />
          <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
          <line x1="12" y1="22.08" x2="12" y2="12" />
        </svg>
      </span>
      <span class="home-nav-label">Orders</span>
    </RouterLink>
    <RouterLink to="/sewee/wishlist" class="home-nav-tile" aria-label="Wishlist">
      <span class="home-nav-icon bg-coral-light text-coral">
        <svg viewBox="0 0 24 24" class="w-5 h-5 stroke-current fill-none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z" />
        </svg>
      </span>
      <span class="home-nav-label">Wishlist</span>
    </RouterLink>
    <RouterLink to="/sewee/profile/measurements" class="home-nav-tile" aria-label="Measurements">
      <span class="home-nav-icon bg-warm text-navy-1">
        <svg viewBox="0 0 24 24" class="w-5 h-5 stroke-current fill-none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M2 14l8-8 12 12-8 8L2 14z" />
          <path d="M5 11l2 2" />
          <path d="M8 8l2 2" />
          <path d="M11 5l2 2" />
          <path d="M14 14l2 2" />
        </svg>
      </span>
      <span class="home-nav-label">Sizes</span>
    </RouterLink>
  </div>

  <!-- Recent activity — one compact line, view-all inline -->
  <RouterLink
    v-if="latestActivity"
    :to="latestActivity.href || '/sewee/activity'"
    class="mx-5 mb-4 flex items-center gap-2.5 bg-white border border-line rounded-card px-3.5 py-2.5 hover:border-gold transition-colors"
  >
    <span class="w-7 h-7 rounded-full bg-warm grid place-items-center flex-shrink-0">
      <svg viewBox="0 0 24 24" class="w-3.5 h-3.5 stroke-navy-1 fill-none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="12" cy="12" r="10" />
        <polyline points="12 6 12 12 16 14" />
      </svg>
    </span>
    <div class="flex-1 min-w-0">
      <div class="text-[12px] text-ink-1 font-bold truncate">{{ latestActivity.title }}</div>
    </div>
    <span class="text-[10px] text-ink-3 flex-shrink-0">{{ formatTimeAgo(latestActivity.createdAt) }}</span>
    <span class="text-[10px] font-bold text-gold flex-shrink-0">All ›</span>
  </RouterLink>

  <!-- Flash sale banner -->
  <RouterLink
    to="/marketplace"
    class="mx-5 mb-4 rounded-[18px] px-4 py-3.5 relative overflow-hidden flex items-center gap-3.5 text-white transition-transform active:scale-[0.99]"
    style="background: linear-gradient(135deg, #0d1b2a 0%, #1a3050 50%, #1b2d45 100%)"
  >
    <span
      class="absolute -top-5 -right-5 w-24 h-24 rounded-full"
      style="background: rgba(201, 168, 76, 0.15)"
    />
    <span
      class="absolute -bottom-8 left-[40%] w-20 h-20 rounded-full"
      style="background: rgba(232, 93, 74, 0.1)"
    />
    <span
      class="relative z-10 w-11 h-11 rounded-[14px] grid place-items-center flex-shrink-0"
      style="background: linear-gradient(135deg, #e85d4a, #ff7a5c)"
    >
      <svg
        viewBox="0 0 24 24"
        class="w-5 h-5 stroke-white fill-none"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
      </svg>
    </span>
    <div class="relative z-10 flex-1 min-w-0">
      <div class="text-[9px] font-extrabold text-coral tracking-wider">⚡ FLASH SALE LIVE</div>
      <div class="text-sm font-bold mt-0.5">Premium lace — 30% off</div>
      <div class="text-[10px] text-white/45 mt-0.5">Swiss voile · French lace · Limited stock</div>
    </div>
    <div
      class="relative z-10 bg-coral/20 border border-coral/40 rounded-lg px-2.5 py-1.5 text-center flex-shrink-0"
    >
      <div class="text-sm font-extrabold text-coral font-display">{{ flashLabel }}</div>
      <div class="text-[8px] text-coral/70 font-bold tracking-wider">HRS LEFT</div>
    </div>
  </RouterLink>

  <!-- Quick categories -->
  <div class="flex justify-around px-2 pb-4">
    <RouterLink
      v-for="cat in mockQuickCategories"
      :key="cat.key"
      :to="{ path: '/search', query: { q: cat.label } }"
      class="flex flex-col items-center gap-1.5 px-2 transition-transform hover:-translate-y-0.5"
    >
      <div :class="['w-[50px] h-[50px] rounded-2xl grid place-items-center text-2xl', cat.tone]">
        {{ cat.emoji }}
      </div>
      <span class="text-[9.5px] font-bold text-ink-2">{{ cat.label }}</span>
    </RouterLink>
  </div>

  <!-- Top fashioners -->
  <div class="itta-section">
    <h2 class="itta-section-title">Top fashioners near you</h2>
    <RouterLink to="/marketplace" class="itta-section-link">See all ›</RouterLink>
  </div>
  <div class="flex gap-3 px-5 pb-1 overflow-x-auto no-scrollbar stagger">
    <FashionerCard
      v-for="f in topFashioners"
      :key="f.id"
      :fashioner="f"
      @click="goToFashioner(f.id)"
    />
  </div>

  <!-- Trending designs -->
  <div class="itta-section">
    <h2 class="itta-section-title">Trending designs</h2>
    <span class="itta-section-link">Explore ›</span>
  </div>
  <div class="flex gap-3 px-5 pb-1 overflow-x-auto no-scrollbar stagger">
    <DesignCard
      v-for="d in designsWithBookmark"
      :key="d.id"
      :design="d"
      class="cursor-pointer"
      @click="goToDesign(d.id)"
      @toggle-bookmark="toggleBookmark"
    />
  </div>

  <!-- Fresh fabrics -->
  <div class="itta-section">
    <h2 class="itta-section-title">Fresh fabrics</h2>
    <RouterLink to="/marketplace" class="itta-section-link">Shop all ›</RouterLink>
  </div>
  <div class="flex gap-2.5 px-5 pb-1 overflow-x-auto no-scrollbar stagger">
    <FabricMiniCard
      v-for="f in mockFabrics"
      :key="f.id"
      :fabric="f"
      @click="goToFabric(f.id)"
    />
  </div>

  <!-- Marketplace peek -->
  <RouterLink
    to="/marketplace"
    class="block mx-5 my-4 rounded-[20px] p-4 relative overflow-hidden cursor-pointer transition-transform hover:translate-x-0.5"
    style="background: linear-gradient(135deg, #f7f3ec, #ede7da); border: 1px solid #e0ddd5"
  >
    <span
      class="absolute -top-8 -right-8 w-32 h-32 rounded-full"
      style="background: rgba(201, 168, 76, 0.1)"
    />
    <div class="relative z-10 flex items-center gap-2.5 mb-3">
      <div class="w-10 h-10 rounded-xl bg-gold grid place-items-center flex-shrink-0">
        <svg
          viewBox="0 0 24 24"
          class="w-5 h-5 stroke-navy-1 fill-none"
          stroke-width="2"
          stroke-linecap="round"
        >
          <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z" />
          <line x1="3" y1="6" x2="21" y2="6" />
          <path d="M16 10a4 4 0 01-8 0" />
        </svg>
      </div>
      <div class="min-w-0">
        <div class="text-sm font-extrabold text-ink-1">Fabric marketplace</div>
        <div class="text-[10px] text-ink-3 mt-0.5">420+ fabrics · Buy & ship to your fashioner</div>
      </div>
      <div class="ml-auto text-lg text-gold">›</div>
    </div>
    <div class="relative z-10 flex gap-1.5">
      <div
        class="flex-1 h-[60px] rounded-xl relative overflow-hidden"
        style="background: linear-gradient(135deg, #cd853f, #a0522d)"
      >
        <span
          class="absolute bottom-1 left-1.5 text-[8px] font-bold text-white"
          style="text-shadow: 0 1px 4px rgba(0, 0, 0, 0.4)"
          >Ankara</span
        >
      </div>
      <div
        class="flex-1 h-[60px] rounded-xl relative overflow-hidden"
        style="background: linear-gradient(135deg, #daa520, #b8860b)"
      >
        <span
          class="absolute bottom-1 left-1.5 text-[8px] font-bold text-white"
          style="text-shadow: 0 1px 4px rgba(0, 0, 0, 0.4)"
          >Aso-Oke</span
        >
      </div>
      <div
        class="flex-1 h-[60px] rounded-xl relative overflow-hidden"
        style="background: linear-gradient(135deg, #e0d0e0, #c0a0c0)"
      >
        <span
          class="absolute bottom-1 left-1.5 text-[8px] font-bold text-white"
          style="text-shadow: 0 1px 4px rgba(0, 0, 0, 0.4)"
          >Lace</span
        >
      </div>
      <div
        class="flex-1 h-[60px] rounded-xl relative overflow-hidden"
        style="background: linear-gradient(135deg, #4a8a8a, #2f4f4f)"
      >
        <span
          class="absolute bottom-1 left-1.5 text-[8px] font-bold text-white"
          style="text-shadow: 0 1px 4px rgba(0, 0, 0, 0.4)"
          >Guinea</span
        >
      </div>
    </div>
  </RouterLink>

  <!-- Trending styles (public sew posts — read-only inspiration) -->
  <div class="itta-section">
    <h2 class="itta-section-title">Trending styles</h2>
    <RouterLink to="/sewee/posts" class="itta-section-link">View all ›</RouterLink>
  </div>
  <div class="px-5 grid gap-2.5 stagger">
    <SewPostCard
      v-for="p in mockSewPosts.slice(0, 3)"
      :key="p.id"
      :post="p"
      variant="peek"
      @click="goToPost(p.id)"
    />
  </div>
</template>

