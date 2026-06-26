<script setup lang="ts">
// Explicit name so KeepAlive in ClientLayout can match this root tab and
// preserve its state when switching to a sibling tab and back.
defineOptions({ name: 'HomePage' });
import { computed, onMounted, ref } from 'vue';
import { useRequest } from '@/services/alova';
import { useRouter } from 'vue-router';
import HomeHeroCarousel from '@/components/ui/HomeHeroCarousel.vue';
import HomeExplore from '@/components/domain/HomeExplore.vue';
import HomeFlashSaleBanner, {
  type FlashSaleProduct,
} from '@/components/domain/HomeFlashSaleBanner.vue';
import HomeTopBar from '@/components/domain/HomeTopBar.vue';
import HomeSearchTabs from '@/components/domain/HomeSearchTabs.vue';
import PullToRefresh from '@/components/ui/PullToRefresh.vue';
import HomeQuickNav from '@/components/domain/HomeQuickNav.vue';
import HomeTailorsRail from '@/components/domain/HomeTailorsRail.vue';
import HomeDesignsRail from '@/components/domain/HomeDesignsRail.vue';
import HomeFabricsRail from '@/components/domain/HomeFabricsRail.vue';
import HomeSewPostsRail from '@/components/domain/HomeSewPostsRail.vue';
import HomeRecentlyViewedRail from '@/components/domain/HomeRecentlyViewedRail.vue';
import HomeActivityPeek from '@/components/domain/HomeActivityPeek.vue';
import CategoryHero from '@/components/domain/CategoryHero.vue';
import { enkayDesigns } from '@/data/enkay-stub';
import { heroSlides, marketSubCategories } from '@/data/landing-content';
import { findCollection } from '@/data/collections-mock';
import { bidsApi } from '@/services/api/bids';
import { tailorsApi } from '@/services/api/tailors';
import { designsApi } from '@/services/api/designs';
import { fabricsApi } from '@/services/api/fabrics';
import { sewPostsApi } from '@/services/api/sew-posts';
import { collectionsApi } from '@/services/api/collections';
import { useAuthStore } from '@/stores/auth';
import { useWishlistStore } from '@/stores/wishlist';
import { useUiStore } from '@/stores/ui';
import { useGamificationStore } from '@/stores/gamification';
import { useMeasurementsStore } from '@/stores/measurements';
import { useRentalsStore } from '@/stores/rentals';
import { completionPercent } from '@/data/measurements-mock';
import { ZONES } from '@/data/measurement-zones';
import { designImageFor } from '@/utils/images';
import { filterByContentPref } from '@/utils/content-pref';
import { parseDemoCount } from '@/utils/demo-visuals';
import type { Client, Design, MarketKind } from '@/types/domain';

const router = useRouter();
const auth = useAuthStore();
const wishlist = useWishlistStore();
const ui = useUiStore();
const game = useGamificationStore();
const measurements = useMeasurementsStore();
const rentalsStore = useRentalsStore();

// Client content preference — drives a soft feed bias toward female / male
// / all. Items tagged unisex (or untagged) always show.
const contentPref = computed(() => (auth.user as Client | null)?.contentGender ?? 'all');

// Active-rentals count for the nav tile. Reads off the local rentals
// store — bookings persist in localStorage so the count is correct
// across page refreshes without a roundtrip.
const activeRentals = computed(() => rentalsStore.totalActive);

// Discovery rails — fire in parallel on mount. Paginated lists unwrap `.data`;
// trending designs and the sew-post preview return bare arrays. Each `send`
// is captured so pull-to-refresh can re-fire them all in parallel.
const {
  data: creatorsRes,
  loading: loadingCreators,
  send: refreshCreators,
} = useRequest(() => tailorsApi.list({ filter: 'top', perPage: 12 }), { immediate: true });
const tailors = computed(() => creatorsRes.value?.data ?? []);

const {
  data: trendingRes,
  loading: loadingTrending,
  send: refreshTrending,
} = useRequest(() => designsApi.trending(), {
  immediate: true,
});
// Trending designs feed = the API response plus EnKay's demo catalog
// sprinkled in at random positions. Pure stub-data injection for the
// demo; remove once a real backend tailor entry exists for EnKay.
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

const {
  data: fabricsRes,
  loading: loadingFabrics,
  send: refreshFabrics,
} = useRequest(() => fabricsApi.list({ perPage: 12 }), { immediate: true });
const fabrics = computed(() => fabricsRes.value?.data ?? []);

// Over-fetch and client-filter to the first 3 posts that have visuals
// (real uploads OR a `__demo:N` tag). Stopgap until the preview endpoint
// accepts `?hasVisuals=true` server-side — see BACKEND_TODO §8.e.
const {
  data: sewPostsRes,
  loading: loadingSewPosts,
  send: refreshSewPosts,
} = useRequest(() => sewPostsApi.preview(12), { immediate: true });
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
const { data: shortlistedRes, send: refreshShortlist } = useRequest(
  () => bidsApi.shortlistedForClient(),
  { immediate: true, initialData: [] },
);
const shortlistCount = computed(() => shortlistedRes.value?.length ?? 0);

// Pull-to-refresh handler. Fires every page-level fetch in parallel; the
// PullToRefresh wrapper awaits this and holds the loader visible until done.
async function refreshAll(): Promise<void> {
  await Promise.allSettled([
    refreshCreators(),
    refreshTrending(),
    refreshFabrics(),
    refreshSewPosts(),
    refreshShortlist(),
    measurements.load(),
  ]);
}
const measurementsMissing = computed(() => {
  const p = measurements.defaultProfile;
  if (!p) return 0;
  const pct = completionPercent(p);
  if (pct >= 100) return 0;
  // How many zones are still un-measured against the full ZONES set.
  // The NavCountBadge caps at 20+ so a brand-new profile reads as
  // "20+" rather than a literal "26" which would look alarmist.
  return Math.max(0, ZONES.length - Object.values(p.values).filter((v) => v != null).length);
});

function goToCreator(id: string) {
  void router.push(`/tailors/${id}`);
}
function goToDesign(d: Design) {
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

const designsWithBookmark = computed(() =>
  filterByContentPref(trendingDesigns.value, contentPref.value).map((d) => ({
    ...d,
    bookmarked: wishlist.hasDesign(d.id),
  })),
);

// Picked-for-you rail. Stub today — pulls from the same trending pool in
// reverse + skips nothing for now (slice trims to 8). The bookmark flag is
// already layered on by `designsWithBookmark` above.
// BACKEND_TODO: replace with a real /me/picks endpoint that personalises
// off wishlist, recent views, contentGender, and order history.
const pickedForYou = computed(() => [...designsWithBookmark.value].reverse().slice(0, 8));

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

// Flash-sale collection metadata — drives the live `expiresAt` on the
// banner so the home countdown and the destination `/c/flash-sale-weekend`
// page stay in lockstep. Same backend-with-fallback pattern as the
// collection page itself (BACKEND_TODO §8.k).
const {
  data: flashSaleCollection,
  onError: onFlashSaleError,
  update: updateFlashSale,
} = useRequest(() => collectionsApi.detail('flash-sale-weekend'), { immediate: true });

onFlashSaleError(() => {
  const local = findCollection('flash-sale-weekend');
  updateFlashSale({ data: local ?? undefined });
});

const flashSaleExpiresAt = computed(() => flashSaleCollection.value?.expiresAt);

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

function switchTab(key: string) {
  if (key === activeTab.value) return;
  activeTab.value = key;
  // Reset the sub-pill so the new section opens to "All" rather than
  // carrying over the previous tab's selection.
  activeSub.value = '';
}
</script>

<template>
  <HomeTopBar />

  <HomeSearchTabs
    :tabs="HOME_TABS"
    :active-tab="activeTab"
    @select-tab="switchTab"
    @search="goToSearch"
  />

  <!-- Tab body wrapped in pull-to-refresh. Drag down at the top of the page
       to reveal a white loader strip between the sticky tabs above and the
       spotlight content below; release past threshold fires `refreshAll()`
       which re-fetches every page-level rail in parallel. -->
  <PullToRefresh :on-refresh="refreshAll">
  <!-- Keyed wrapper makes Vue mount the new tab fresh on switch; no
       transition — instant swap. -->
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
        <HomeExplore :kind="activeTabDef.kind" :category="effectiveCategory" />
      </template>

      <!-- Explore tab: the full curated home with the marketplace mixed
           feed at the tail as "More to love". -->
      <template v-else>
        <!-- Hero → CTAs → Flash sale: these three stack with NO grey gutter
             between them. Only the flash banner contributes section-gap
             *below* itself to separate this cluster from the rails. -->
        <HomeHeroCarousel :slides="heroSlides" />

        <HomeQuickNav
          :rewards-count="rewardsCount"
          :active-rentals="activeRentals"
          :shortlist-count="shortlistCount"
          :wishlist-count="wishlistCount"
          :measurements-missing="measurementsMissing"
        />

        <HomeFlashSaleBanner
          to="/c/flash-sale-weekend"
          :products="flashSaleProducts"
          :loading="loadingTrending"
          :expires-at="flashSaleExpiresAt"
        />

        <!-- Latest activity peek: filtered to incoming/meaningful events
             (bids, orders, milestones, reviews). Self-actions like
             design-saved and creator-followed never appear here —
             they live on the full /client/activity timeline only.
             Hidden when no qualifying events. Sits between the
             marketing cluster and the discovery rails so the home
             reads as "deals → updates → discover". -->
        <HomeActivityPeek />

        <HomeTailorsRail
          :tailors="tailors"
          :loading="loadingCreators"
          @select="goToCreator"
        />

        <HomeDesignsRail
          title="Trending designs"
          link="/c/trending-designs"
          link-label="Explore ›"
          key-prefix="trending"
          :designs="designsWithBookmark"
          :loading="loadingTrending"
          @select="goToDesign"
        />

        <HomeFabricsRail
          :fabrics="fabrics"
          :loading="loadingFabrics"
          @select="goToFabric"
        />

        <!-- Personal history: hidden when empty so first-time users never
             see a placeholder section. Renders above "Picked for you" so
             the two personal rails read as a continuation. -->
        <HomeRecentlyViewedRail />

        <HomeDesignsRail
          title="Picked for you"
          link="/c/picked-for-you"
          link-label="More ›"
          key-prefix="picked"
          :designs="pickedForYou"
          :loading="loadingTrending"
          @select="goToDesign"
        />

        <HomeSewPostsRail
          :posts="sewPosts"
          :loading="loadingSewPosts"
          @select="goToPost"
        />

        <!-- "More to love" — mixed marketplace feed at the tail of the
             Explore tab. No `kind` prop so the grid pulls across every
             category. -->
        <HomeExplore title="More to love" />
      </template>
    </div>
  </PullToRefresh>
</template>

