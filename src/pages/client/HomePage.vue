<script setup lang="ts">
// Explicit name so KeepAlive in ClientLayout can match this root tab and
// preserve its state when switching to a sibling tab and back.
defineOptions({ name: 'HomePage' });
import { computed, onMounted, ref } from 'vue';
import { useRequest } from '@/services/alova';
import { RouterLink, useRouter } from 'vue-router';
import HomeHeroCarousel from '@/components/ui/HomeHeroCarousel.vue';
import AppLogo from '@/components/ui/AppLogo.vue';
import NavCountBadge from '@/components/ui/NavCountBadge.vue';
import CreatorCard from '@/components/domain/CreatorCard.vue';
import DesignCard from '@/components/domain/DesignCard.vue';
import FabricMiniCard from '@/components/domain/FabricMiniCard.vue';
import SewPostCard from '@/components/domain/SewPostCard.vue';
import AppSkeleton from '@/components/ui/AppSkeleton.vue';
import CreatorCardSkeleton from '@/components/skeletons/CreatorCardSkeleton.vue';
import DesignCardSkeleton from '@/components/skeletons/DesignCardSkeleton.vue';
import SewPostCardSkeleton from '@/components/skeletons/SewPostCardSkeleton.vue';
import HomeExplore from '@/components/domain/HomeExplore.vue';
import HomeFlashSaleBanner, {
  type FlashSaleProduct,
} from '@/components/domain/HomeFlashSaleBanner.vue';
import { enkayDesigns } from '@/data/enkay-stub';
import IconBell from '@/components/icons/IconBell.vue';
import IconSearch from '@/components/icons/IconSearch.vue';
import IconGift from '@/components/icons/IconGift.vue';
import IconBox from '@/components/icons/IconBox.vue';
import IconStar from '@/components/icons/IconStar.vue';
import IconHeart from '@/components/icons/IconHeart.vue';
import IconRuler from '@/components/icons/IconRuler.vue';
import { heroSlides } from '@/data/landing-content';
import { bidsApi } from '@/services/api/bids';
import { ordersApi } from '@/services/api/orders';
import { creatorsApi } from '@/services/api/creators';
import { designsApi } from '@/services/api/designs';
import { fabricsApi } from '@/services/api/fabrics';
import { sewPostsApi } from '@/services/api/sew-posts';
import { useAuthStore } from '@/stores/auth';
import { useWishlistStore } from '@/stores/wishlist';
import { useUiStore } from '@/stores/ui';
import { useGamificationStore } from '@/stores/gamification';
import { useMeasurementsStore } from '@/stores/measurements';
import { completionPercent } from '@/data/measurements-mock';
import { designImageFor } from '@/utils/images';
import { filterByContentPref } from '@/utils/content-pref';
import { parseDemoCount } from '@/utils/demo-visuals';
import type { Client, MarketKind } from '@/types/domain';
import CategoryHero from '@/components/domain/CategoryHero.vue';
import { marketSubCategories } from '@/data/landing-content';

const router = useRouter();
const auth = useAuthStore();
const wishlist = useWishlistStore();
const ui = useUiStore();
const game = useGamificationStore();
const measurements = useMeasurementsStore();

// Client content preference — drives a soft feed bias toward female / male
// / all. Items tagged unisex (or untagged) always show.
const contentPref = computed(() => (auth.user as Client | null)?.contentGender ?? 'all');

// Active-order count for the nav tile; scope server-side and read the meta total.
const { data: ordersRes } = useRequest(() => ordersApi.list({ status: 'active', perPage: 1 }), {
  immediate: true,
});
const activeOrders = computed(() => ordersRes.value?.meta.total ?? 0);

// Discovery rails — fire in parallel on mount. Paginated lists unwrap `.data`;
// trending designs and the sew-post preview return bare arrays.
// Top-ranked server-side (`filter: 'top'`); the rail shows the best handful.
const { data: creatorsRes, loading: loadingCreators } = useRequest(
  () => creatorsApi.list({ filter: 'top', perPage: 12 }),
  { immediate: true },
);
const creators = computed(() => creatorsRes.value?.data ?? []);

const { data: trendingRes, loading: loadingTrending } = useRequest(() => designsApi.trending(), {
  immediate: true,
});
// Trending designs feed = the API response plus EnKay's demo catalog
// sprinkled in at random positions. Pure stub-data injection for the
// demo; remove once a real backend creator entry exists for EnKay.
const trendingDesigns = computed(() => {
  const api = trendingRes.value ?? [];
  if (!enkayDesigns.length) return api;
  // Deterministic interleave: insert each EnKay design every ~3 slots so
  // they read as "mixed in" rather than clumped at one end.
  const merged = [...api];
  enkayDesigns.forEach((d, i) => {
    const pos = Math.min(merged.length, i * 3 + 1);
    merged.splice(pos, 0, d);
  });
  return merged;
});

const { data: fabricsRes, loading: loadingFabrics } = useRequest(
  () => fabricsApi.list({ perPage: 12 }),
  { immediate: true },
);
const fabrics = computed(() => fabricsRes.value?.data ?? []);

// Over-fetch and client-filter to the first 3 posts that have visuals
// (real uploads OR a `__demo:N` tag). Stopgap until the preview endpoint
// accepts `?hasVisuals=true` server-side — see BACKEND_TODO §8.e.
const { data: sewPostsRes, loading: loadingSewPosts } = useRequest(() => sewPostsApi.preview(12), {
  immediate: true,
});
const sewPosts = computed(() =>
  (sewPostsRes.value ?? [])
    .filter((p) => (p.visuals?.length ?? 0) > 0 || parseDemoCount(p.tags) > 0)
    .slice(0, 3),
);

onMounted(() => {
  void measurements.load();
});

// Counts that hang on the home nav tiles.
const rewardsCount = computed(() => game.claimableCount);
const wishlistCount = computed(() => wishlist.totalCount);
const { data: shortlistedRes } = useRequest(() => bidsApi.shortlistedForClient(), {
  immediate: true,
  initialData: [],
});
const shortlistCount = computed(() => shortlistedRes.value?.length ?? 0);
const measurementsMissing = computed(() => {
  const p = measurements.defaultProfile;
  if (!p) return 0;
  const pct = completionPercent(p);
  if (pct >= 100) return 0;
  // 6 standard zones; show how many are still missing.
  return Math.max(0, 6 - Object.values(p.values).filter((v) => v != null).length);
});

function goToCreator(id: string) {
  void router.push(`/creators/${id}`);
}
function goToDesign(d: { id: string; isPremium?: boolean }) {
  // Premium designs are access-gated server-side: the backend returns 404 on
  // /designs/:id when the viewer isn't an Itta Plus subscriber, which would
  // dump them on the page's "Design not found" fallback. Catch it here and
  // route to the subscription upsell instead.
  const client = auth.user as Client | null;
  if (d.isPremium && !client?.plusSubscriber) {
    ui.toast('This design is for Itta Plus members', 'info');
    void router.push('/settings/subscription');
    return;
  }
  void router.push(`/designs/${d.id}`);
}
function goToFabric(listingId?: string) {
  // Fabrics open via their marketplace listing, not their own (listable) id.
  if (listingId) void router.push(`/marketplace/${listingId}`);
}
function goToPost(id: string) {
  void router.push(`/client/posts/${id}`);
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
  filterByContentPref(trendingDesigns.value, contentPref.value).map((d) => ({
    ...d,
    bookmarked: wishlist.hasDesign(d.id),
  })),
);

// Picked-for-you rail. Stub today — pulls from the same trending pool in
// reverse + skips the first 3 items so it doesn't duplicate the Trending
// rail above. The bookmark flag is layered on per-item like Trending.
// BACKEND_TODO: replace with a real /me/picks endpoint that personalises
// off wishlist, recent views, contentGender, and order history.
const pickedForYou = computed(() =>
  [...designsWithBookmark.value].reverse().slice(0, 8),
);

// Three products shown inside the flash-sale banner strip. Pulled from
// trending designs and reshaped to the banner's flat product shape.
const flashSaleProducts = computed<FlashSaleProduct[]>(() =>
  designsWithBookmark.value.slice(0, 3).map((d) => ({
    id: d.id,
    name: d.title,
    price: d.price,
    imageUrl: designImageFor(d),
  })),
);

const topCreators = computed(() => creators.value);

// Top-level home tabs. The chip strip sits sticky under the search bar;
// switching off "Explore" swaps the whole body to that filter's marketplace
// feed. Three kinds + a curated mix of sub-categories for browsing depth.
interface HomeTab {
  key: string;
  label: string;
  kind?: MarketKind;
  category?: string;
}
const HOME_TABS: HomeTab[] = [
  { key: 'explore', label: 'Explore' },
  { key: 'ready-made', label: 'Ready-made', kind: 'ready-made' },
  { key: 'agbada', label: 'Agbada', category: 'Agbada' },
  { key: 'senator', label: 'Senator', category: 'Senator' },
  { key: 'kaftan', label: 'Kaftan', category: 'Kaftan' },
  { key: 'gown', label: 'Gowns', category: 'Gown' },
  { key: 'fabric', label: 'Fabrics', kind: 'fabric' },
  { key: 'ankara', label: 'Ankara', category: 'ankara' },
  { key: 'aso-oke', label: 'Aso-Oke', category: 'aso-oke' },
  { key: 'lace', label: 'Lace', category: 'lace' },
  { key: 'accessory', label: 'Accessories', kind: 'accessory' },
  { key: 'gele', label: 'Gele', category: 'Gele' },
  { key: 'bags', label: 'Bags', category: 'Bags' },
  { key: 'shoes', label: 'Shoes', category: 'Shoes' },
];
const activeTab = ref<string>('explore');
const activeTabDef = computed<HomeTab>(
  () => HOME_TABS.find((t) => t.key === activeTab.value) ?? HOME_TABS[0]!,
);
const isExploreTab = computed(() => activeTab.value === 'explore');

// Sub-category filter, scoped per-tab. Reset to "All" when the user
// jumps to a different tab so the new section opens clean.
const activeSub = ref<string>('');

// Sub-pills shown below the hero. Kind-level tabs draw from the existing
// SUB_CATEGORIES (Agbada, Senator, Ankara, etc.). Sub-category tabs already
// carry their own filter so they get no further pills.
const heroSubs = computed<string[]>(() => {
  if (!activeTabDef.value.kind) return [];
  return marketSubCategories(activeTabDef.value.kind);
});

// Tab-specific hero copy. Keeps the feed feeling editorial rather than
// just "products in {category}". Fall through to a generic phrase if the
// tab key isn't in the map.
const HERO_COPY: Record<string, { caption: string; title: string }> = {
  'ready-made': { caption: 'Daily deals', title: 'Ready to wear, ready to ship' },
  'agbada': { caption: 'Signature', title: 'Agbada classics' },
  'senator': { caption: 'Tailored', title: 'Senator suits, modern cut' },
  'kaftan': { caption: 'Comfort', title: 'Kaftan, breathable luxury' },
  'gown': { caption: 'Occasion', title: 'Statement gowns' },
  'fabric': { caption: 'By the yard', title: 'Fabrics for your sew' },
  'ankara': { caption: 'Bold prints', title: 'Ankara, every season' },
  'aso-oke': { caption: 'Heritage', title: 'Aso-Oke, woven in Nigeria' },
  'lace': { caption: 'Premium', title: 'Lace for the occasion' },
  'accessory': { caption: 'Finish the look', title: 'Caps, beads, bags & more' },
  'gele': { caption: 'Headwrap', title: 'Gele, statement crowns' },
  'bags': { caption: 'Carry it well', title: 'Bags for every outfit' },
  'shoes': { caption: 'Step out', title: 'Shoes that finish the fit' },
};
const heroForTab = computed(() => {
  const c = HERO_COPY[activeTab.value];
  return c ?? { caption: 'Shop', title: activeTabDef.value.label };
});

// The HomeExplore feed reads kind + category. The sub-pill, when set,
// trumps a tab-level category (sub is the more specific filter).
const effectiveCategory = computed(() => activeSub.value || activeTabDef.value.category);

// Track the previous tab's index so the transition can pick a direction —
// swiping to a right-side tab slides the new body in from the right; to a
// left-side tab, from the left. Subtle, but matches the user mental model
// of "moving along the tab row".
const prevTabIndex = ref(0);
const slideDirection = ref<'left' | 'right'>('right');
function switchTab(key: string) {
  const nextIndex = HOME_TABS.findIndex((t) => t.key === key);
  if (nextIndex === -1 || key === activeTab.value) return;
  slideDirection.value = nextIndex > prevTabIndex.value ? 'right' : 'left';
  prevTabIndex.value = nextIndex;
  activeTab.value = key;
  // Reset the sub-pill so the new section opens to "All" rather than
  // carrying over the previous tab's selection.
  activeSub.value = '';
}
</script>

<template>
  <!-- Header (scrolls away). Naked white on white — no border, no shadow.
       Bell sits without a chip background so it reads like an icon, not a
       button, matching the rest of the home chrome. -->
  <header
    class="px-5 pb-2.5 flex items-center justify-between bg-white"
    style="padding-top: max(0.75rem, env(safe-area-inset-top))"
  >
    <AppLogo tone="dark" :height="32" />
    <RouterLink
      to="/client/notifications"
      class="relative w-9 h-9 grid place-items-center text-navy-1 hover:text-gold-dark transition-colors"
      aria-label="Notifications"
    >
      <IconBell :size="18" />
      <span class="absolute top-1 right-1 w-2 h-2 rounded-full bg-coral border-2 border-white" />
    </RouterLink>
  </header>

  <!-- Sticky top stack: search bar + tab strip live in a SINGLE sticky
       container so they share one continuous bg-white surface. Two stacked
       sticky elements (top-0 + top-[60px]) hairline a faint seam where they
       meet because the browser composites them on separate layers; one
       container collapses that seam. Both pin together when scrolling — the
       outer container is what's sticky, the inner children just stack. -->
  <div class="sticky top-0 z-40 bg-white">
    <div class="pt-2 pb-2">
      <!-- Search composer. The magnifier sits in a self-contained
           rounded button on the right, with breathing room on all sides
           (pl-3.5 pr-1.5 py-1) — not glued to the composer's edges. -->
      <div
        class="mx-5 border border-line rounded-[14px] pl-3.5 pr-0.5 py-0.5 flex items-center gap-1.5 cursor-pointer transition-colors hover:border-gold"
        @click="goToSearch"
      >
        <span class="text-xs text-ink-3 flex-1 truncate"
          >Search creators, designs, fabrics…</span
        >
        <span
          class="text-[9px] font-bold text-gold bg-gold/15 px-2 py-0.5 rounded-md tracking-wider"
          >FASHION ID</span
        >
        <span
          class="w-8 h-8 rounded-[10px] bg-navy-1 text-white grid place-items-center shrink-0"
        >
          <IconSearch :size="14" />
        </span>
      </div>
    </div>

    <!-- Top-level tab strip: Explore (full home) / Ready-made / Fabrics /
         Accessories. Switching off "Explore" replaces the body below with
         that category's marketplace feed. -->
    <nav aria-label="Home sections">
      <div class="flex gap-5 px-5 pt-1 pb-1 overflow-x-auto no-scrollbar">
        <button
          v-for="t in HOME_TABS"
          :key="t.key"
          type="button"
          :class="[
            'shrink-0 whitespace-nowrap text-sm font-semibold transition-colors',
            activeTab === t.key ? 'text-ink-1' : 'text-ink-3 hover:text-ink-2',
          ]"
          @click="switchTab(t.key)"
        >
          {{ t.label }}
        </button>
      </div>
    </nav>
  </div>

  <!-- Tab body with a slide transition on switch. The keyed wrapper makes
       Vue treat each tab as a fresh mount, so the transition runs every
       time activeTab changes. Direction picked from slideDirection so the
       new body slides in from the side of the chip you tapped. -->
  <Transition
    :name="slideDirection === 'right' ? 'tab-slide-right' : 'tab-slide-left'"
    mode="out-in"
  >
    <div :key="activeTab">
      <!-- Category-tab body: hero + filled sub-pill row + product feed.
           Sub-pills only render for kind-level tabs (they're the only
           ones with a meaningful secondary axis). Sub-category tabs
           (Agbada, Lace, etc.) already carry their own filter and skip
           the pill row. -->
      <template v-if="!isExploreTab">
        <CategoryHero
          v-model="activeSub"
          :tab-key="activeTab"
          :caption="heroForTab.caption"
          :title="heroForTab.title"
          :subs="heroSubs"
          :kind="activeTabDef.kind"
        />
        <HomeExplore
          :kind="activeTabDef.kind"
          :category="effectiveCategory"
        />
      </template>

      <!-- Explore tab: the full curated home with the marketplace mixed
           feed at the tail as "More to love". Every block here is wrapped
           in .page-section so heading + content stay visually unified
           inside one white container, with the grey body showing in the
           gutters between sections. Banners with their own coloured
           backgrounds use .section-gap (margin only). -->
      <template v-else>
  <!-- Hero → CTAs → Flash sale: these three stack with NO grey gutter
       between them. The hero has no bottom margin, the CTA block sits
       directly under it in bg-white (no .page-section, which would add a
       gap), and the flash sale banner butts directly under the CTAs.
       Only the flash banner contributes section-gap *below* itself to
       separate this cluster from the rails that follow. -->
  <HomeHeroCarousel :slides="heroSlides" />

  <!-- Quick nav row, Rewards, Orders, Shortlist, Wishlist, Sizes. Flush
       with hero above and flash sale below — bg-white only, no margin. -->
  <section class="bg-white pt-3">
    <div class="px-5 pb-3 grid grid-cols-5 gap-2">
      <RouterLink to="/rewards" class="home-nav-tile" aria-label="Rewards">
        <span class="relative w-14 h-14 grid place-items-center">
          <img
            src="/icons/reward_icon_transparent.png"
            alt=""
            class="w-14 h-14 object-contain"
          />
          <NavCountBadge :count="rewardsCount" tone="coral" />
        </span>
        <span class="home-nav-label">Rewards</span>
      </RouterLink>
      <RouterLink to="/client/orders" class="home-nav-tile" aria-label="Orders">
        <span class="home-nav-icon bg-teal-light text-teal relative">
          <IconBox :size="20" />
          <NavCountBadge :count="activeOrders" tone="teal" />
        </span>
        <span class="home-nav-label">Orders</span>
      </RouterLink>
      <RouterLink to="/client/shortlist" class="home-nav-tile" aria-label="Shortlist">
        <span class="relative w-14 h-14 grid place-items-center">
          <img
            src="/icons/shortlist_icon_transparent.png"
            alt=""
            class="w-14 h-14 object-contain"
          />
          <NavCountBadge :count="shortlistCount" tone="coral" />
        </span>
        <span class="home-nav-label">Shortlist</span>
      </RouterLink>
      <RouterLink to="/client/wishlist" class="home-nav-tile" aria-label="Wishlist">
        <span class="home-nav-icon bg-coral-light text-coral relative">
          <IconHeart :size="20" />
          <NavCountBadge :count="wishlistCount" tone="coral" />
        </span>
        <span class="home-nav-label">Wishlist</span>
      </RouterLink>
      <RouterLink to="/client/profile/measurements" class="home-nav-tile" aria-label="Measurements">
        <span class="relative w-14 h-14 grid place-items-center">
          <img
            src="/icons/sizes_icon_transparent_256.png"
            alt=""
            class="w-14 h-14 object-contain"
          />
          <NavCountBadge :count="measurementsMissing" tone="gold" />
        </span>
        <span class="home-nav-label">Sizes</span>
      </RouterLink>
    </div>
  </section>

  <!-- Flash sale banner — blue card with rotating headline, sale-ends
       caption, decorative graphic, and a strip of 3 sale products. Butts
       directly under the CTA section above (no top margin). section-gap
       below separates the hero/CTA/banner cluster from the rails. -->
  <HomeFlashSaleBanner
    to="/marketplace"
    :products="flashSaleProducts"
    :loading="loadingTrending"
  />

  <!-- Bridal rentals — promo strip. Sits between the flash-sale cluster
       and the discovery rails so it reads as a parallel-track surface
       (rent instead of buy). Gold cream gradient to evoke bridal. -->
  <RouterLink
    to="/rentals"
    class="block section-gap mx-5 rounded-card overflow-hidden relative"
    style="background: linear-gradient(135deg, #faf3e6, #efd8b3, #c89a5d)"
  >
    <div class="relative z-10 flex items-center gap-3 px-4 py-4">
      <div
        class="w-12 h-12 rounded-[14px] bg-white/70 grid place-items-center flex-shrink-0 text-gold-dark"
      >
        <svg
          viewBox="0 0 24 24"
          class="w-6 h-6 stroke-current fill-none"
          stroke-width="1.8"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <circle cx="12" cy="15" r="6" />
          <path d="M9 5h6l-2 4h-2z" />
        </svg>
      </div>
      <div class="flex-1 min-w-0">
        <div class="text-[10px] font-bold text-gold-dark tracking-wider">BRIDAL RENTALS</div>
        <div class="text-sm font-bold text-navy-1 mt-0.5">Tiaras, veils, jewellery & more</div>
        <div class="text-[10px] text-navy-1/70 mt-0.5">Rent by the day · deposit refunded</div>
      </div>
      <span
        class="w-8 h-8 rounded-full bg-navy-1 text-white grid place-items-center text-base flex-shrink-0"
      >
        ›
      </span>
    </div>
  </RouterLink>

  <!-- Top creators -->
  <section class="page-section pb-3">
    <div class="itta-section">
      <h2 class="itta-section-title">Top creators near you</h2>
      <RouterLink to="/creators" class="itta-section-link">See all ›</RouterLink>
    </div>
    <div class="flex gap-3 px-5 overflow-x-auto no-scrollbar stagger">
      <template v-if="loadingCreators && !topCreators.length">
        <CreatorCardSkeleton v-for="i in 4" :key="`cs-${i}`" />
      </template>
      <CreatorCard
        v-else
        v-for="f in topCreators"
        :key="f.id"
        :creator="f"
        @click="goToCreator(f.id)"
      />
    </div>
  </section>

  <!-- Trending designs -->
  <section class="page-section pb-3">
    <div class="itta-section">
      <h2 class="itta-section-title">Trending designs</h2>
      <span class="itta-section-link">Explore ›</span>
    </div>
    <div class="flex gap-3 px-5 overflow-x-auto no-scrollbar stagger">
      <template v-if="loadingTrending && !designsWithBookmark.length">
        <DesignCardSkeleton v-for="i in 4" :key="`ds-${i}`" />
      </template>
      <DesignCard
        v-else
        v-for="d in designsWithBookmark"
        :key="d.id"
        :design="d"
        :show-heart="false"
        class="cursor-pointer"
        @click="goToDesign(d)"
      />
    </div>
  </section>

  <!-- Fresh fabrics -->
  <section class="page-section pb-3">
    <div class="itta-section">
      <h2 class="itta-section-title">Fresh fabrics</h2>
      <RouterLink to="/marketplace" class="itta-section-link">Shop all ›</RouterLink>
    </div>
    <div class="flex gap-2.5 px-5 overflow-x-auto no-scrollbar stagger">
      <template v-if="loadingFabrics && !fabrics.length">
        <article v-for="i in 5" :key="`fs-${i}`" class="w-[110px] flex-shrink-0">
          <AppSkeleton w="w-[110px]" h="h-[110px]" rounded="lg" />
          <AppSkeleton w="w-3/4" h="h-3" class="mt-2" />
          <AppSkeleton w="w-1/2" h="h-2.5" class="mt-1" />
        </article>
      </template>
      <FabricMiniCard
        v-else
        v-for="f in fabrics"
        :key="f.id"
        :fabric="f"
        @click="goToFabric(f.listingId)"
      />
    </div>
  </section>

  <!-- Picked for you — placeholder personalised rail. Sits where the
       redundant marketplace banner used to live. -->
  <section class="page-section pb-3">
    <div class="itta-section">
      <h2 class="itta-section-title">Picked for you</h2>
      <RouterLink to="/marketplace" class="itta-section-link">More ›</RouterLink>
    </div>
    <div class="flex gap-3 px-5 overflow-x-auto no-scrollbar stagger">
      <template v-if="loadingTrending && !pickedForYou.length">
        <DesignCardSkeleton v-for="i in 4" :key="`pf-${i}`" />
      </template>
      <DesignCard
        v-else
        v-for="d in pickedForYou"
        :key="`pf-${d.id}`"
        :design="d"
        :show-heart="false"
        class="cursor-pointer"
        @click="goToDesign(d)"
      />
    </div>
  </section>

  <!-- See what people are asking for — Client posts other Clients have made,
       where Creators are bidding. Rendered as a horizontal scroll of
       quote-style cards so the section reads as overheard requests, not
       another product rail. Each card is 85% of viewport so one fits with
       a peek of the next, signalling more on swipe. -->
  <section class="page-section pb-4">
    <div class="itta-section">
      <h2 class="itta-section-title">See what people are asking for</h2>
      <RouterLink to="/client/posts" class="itta-section-link">View all ›</RouterLink>
    </div>
    <div class="flex gap-3 px-5 overflow-x-auto no-scrollbar stagger">
      <template v-if="loadingSewPosts && !sewPosts.length">
        <div v-for="i in 3" :key="`ss-${i}`" class="w-[85%] shrink-0">
          <SewPostCardSkeleton variant="quote" />
        </div>
      </template>
      <div
        v-else
        v-for="p in sewPosts"
        :key="p.id"
        class="w-[85%] shrink-0"
        @click="goToPost(p.id)"
      >
        <SewPostCard :post="p" variant="quote" />
      </div>
    </div>
  </section>

  <!-- "More to love" — mixed marketplace feed at the tail of the Explore
       tab. No `kind` prop so the grid pulls across every category. -->
  <HomeExplore title="More to love" />
      </template>
    </div>
  </Transition>
</template>

<style scoped>
/* Pure linear slide for tab switches — no opacity fade, just translate.
   Direction is set by slideDirection (tap a chip to the right → new body
   slides in from the right; left chip → from the left). */
.tab-slide-right-enter-active,
.tab-slide-right-leave-active,
.tab-slide-left-enter-active,
.tab-slide-left-leave-active {
  transition: transform 0.22s linear;
}
.tab-slide-right-enter-from { transform: translateX(100%); }
.tab-slide-right-leave-to   { transform: translateX(-100%); }
.tab-slide-left-enter-from  { transform: translateX(-100%); }
.tab-slide-left-leave-to    { transform: translateX(100%); }
</style>
