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
import HomeDiasporaPromo from '@/components/domain/HomeDiasporaPromo.vue';
import HomeSewPostsRail from '@/components/domain/HomeSewPostsRail.vue';
import HomeRecentlyViewedRail from '@/components/domain/HomeRecentlyViewedRail.vue';
import CategoryHero from '@/components/domain/CategoryHero.vue';
import { marketSubCategories } from '@/data/landing-content';
import { carouselApi, type CarouselSlide } from '@/services/api/carousel';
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
import { completionPercent } from '@/utils/measurements';
import { ZONES } from '@/data/measurement-zones';
import { designImageFor } from '@/utils/images';
import { filterByContentPref } from '@/utils/content-pref';
import { parseDemoCount } from '@/utils/demo-visuals';
import { isDemoEmail, DEMO_CLIENT, demoTailorAvatar } from '@/utils/demo-account';
import type { Client, Design, MarketKind } from '@/types/domain';

const router = useRouter();
const auth = useAuthStore();
const wishlist = useWishlistStore();
const ui = useUiStore();
const game = useGamificationStore();
const measurements = useMeasurementsStore();

// Client content preference, drives a soft feed bias toward female / male
// / all. Items tagged unisex (or untagged) always show.
const contentPref = computed(() => (auth.user as Client | null)?.contentGender ?? 'all');

// Discovery rails, fire in parallel on mount. Paginated lists unwrap `.data`;
// trending designs and the sew-post preview return bare arrays. Each `send`
// is captured so pull-to-refresh can re-fire them all in parallel.
const {
  data: tailorsRes,
  loading: loadingTailors,
  send: refreshTailors,
} = useRequest(() => tailorsApi.list({ filter: 'top', perPage: 12 }), { immediate: true });

// DEMO-ONLY: detect the screenshot account (used across this page).
const isDemo = computed(() => isDemoEmail(auth.authUser?.email));

// Fill missing tailor photos from the demo portrait pool so the "Top tailors
// near you" rail isn't a row of initials in screenshots.
const tailors = computed(() => {
  const list = tailorsRes.value?.data ?? [];
  if (!isDemo.value) return list;
  return list.map((t, i) => ({ ...t, avatarUrl: t.avatarUrl || demoTailorAvatar(t.name, i) }));
});

const {
  data: trendingRes,
  loading: loadingTrending,
  send: refreshTrending,
} = useRequest(() => designsApi.trending(), {
  immediate: true,
});
const trendingDesigns = computed(() => trendingRes.value ?? []);

const {
  data: fabricsRes,
  loading: loadingFabrics,
  send: refreshFabrics,
} = useRequest(() => fabricsApi.list({ perPage: 12 }), { immediate: true });
const fabrics = computed(() => fabricsRes.value?.data ?? []);

// Over-fetch and client-filter to the first 3 posts that have visuals
// (real uploads OR a `__demo:N` tag). Stopgap until the preview endpoint
// accepts `?hasVisuals=true` server-side, see BACKEND_TODO §8.e.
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
const rewardsCount = computed(() => (isDemo.value ? DEMO_CLIENT.claimable : game.claimableCount));
const wishlistCount = computed(() =>
  isDemo.value ? DEMO_CLIENT.wishlistCount : wishlist.totalCount,
);
const { data: shortlistedRes, send: refreshShortlist } = useRequest(
  () => bidsApi.shortlistedForClient(),
  { immediate: true, initialData: [] },
);
const shortlistCount = computed(() =>
  isDemo.value ? DEMO_CLIENT.shortlistedCount : (shortlistedRes.value?.length ?? 0),
);

// Pull-to-refresh handler. Fires every page-level fetch in parallel; the
// PullToRefresh wrapper awaits this and holds the loader visible until done.
async function refreshAll(): Promise<void> {
  await Promise.allSettled([
    refreshTailors(),
    refreshTrending(),
    refreshFabrics(),
    refreshSewPosts(),
    refreshShortlist(),
    measurements.load(true),
  ]);
}
const measurementsMissing = computed(() => {
  if (isDemo.value) return DEMO_CLIENT.measurementsMissing;
  const p = measurements.defaultProfile;
  if (!p) return 0;
  const pct = completionPercent(p);
  if (pct >= 100) return 0;
  // How many zones are still un-measured against the full ZONES set.
  // The NavCountBadge caps at 20+ so a brand-new profile reads as
  // "20+" rather than a literal "26" which would look alarmist.
  return Math.max(0, ZONES.length - Object.values(p.values).filter((v) => v != null).length);
});

function goToTailor(id: string) {
  void router.push(`/tailors/${id}`);
}
function goToDesign(d: Design) {
  // Premium designs are access-gated server-side: the backend returns 404 on
  // /designs/:id when the viewer isn't on Premium, which would
  // dump them on the page's "Design not found" fallback. Catch it here and
  // route to the subscription upsell instead.
  const client = auth.user as Client | null;
  if (d.isPremium && !client?.plusSubscriber) {
    ui.toast('This design is for Premium members', 'info');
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
  ui.openSearch();
}

const designsWithBookmark = computed(() =>
  filterByContentPref(trendingDesigns.value, contentPref.value).map((d) => ({
    ...d,
    bookmarked: wishlist.hasDesign(d.id),
  })),
);

// Picked-for-you rail. Stub today, pulls from the same trending pool in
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

// Hero carousel slides, admin-managed (GET /carousel). Hidden while there are none.
const { data: heroSlidesData } = useRequest(() => carouselApi.slides(), { immediate: true });
// A slide whose image is gone (no signed URL) is skipped rather than shown blank.
const heroSlides = computed<CarouselSlide[]>(() =>
  (heroSlidesData.value ?? []).filter((slide) => slide.imageUrl),
);

// The flash sale is whichever published collection is still counting down (an
// `expiresAt` in the future), soonest-ending first. Admins create it; with none
// running the banner hides. Its `expiresAt` drives the banner countdown, so the
// home banner and its `/c/:slug` page stay in lockstep.
const { data: collections } = useRequest(() => collectionsApi.list(), { immediate: true });

const flashSaleCollection = computed(() => {
  const now = Date.now();
  const running = (collections.value ?? []).filter(
    (c) => c.expiresAt && new Date(c.expiresAt).getTime() > now,
  );
  running.sort((a, b) => new Date(a.expiresAt!).getTime() - new Date(b.expiresAt!).getTime());
  return running[0] ?? null;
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
  // Not a filter of this page: opens the Diaspora market (see switchTab).
  { key: 'diaspora', label: 'Diaspora' },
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
  agbada: { caption: 'Signature', title: 'Agbada classics' },
  senator: { caption: 'Tailored', title: 'Senator suits, modern cut' },
  kaftan: { caption: 'Comfort', title: 'Kaftan, breathable luxury' },
  gown: { caption: 'Occasion', title: 'Statement gowns' },
  fabric: { caption: 'By the yard', title: 'Fabrics for your sew' },
  ankara: { caption: 'Bold prints', title: 'Ankara, every season' },
  'aso-oke': { caption: 'Heritage', title: 'Aso-Oke, woven in Nigeria' },
  lace: { caption: 'Premium', title: 'Lace for the occasion' },
  accessory: { caption: 'Finish the look', title: 'Caps, beads, bags & more' },
  gele: { caption: 'Headwrap', title: 'Gele, statement crowns' },
  bags: { caption: 'Carry it well', title: 'Bags for every outfit' },
  shoes: { caption: 'Step out', title: 'Shoes that finish the fit' },
};
const heroForTab = computed(() => {
  const c = HERO_COPY[activeTab.value];
  return c ?? { caption: 'Shop', title: activeTabDef.value.label };
});

// The HomeExplore feed reads kind + category. The sub-pill, when set,
// trumps a tab-level category (sub is the more specific filter).
const effectiveCategory = computed(() => activeSub.value || activeTabDef.value.category);

function switchTab(key: string) {
  // The Diaspora tab is a doorway to its own market, kept in the sticky tab
  // strip so it is always one tap away from the top of the home page.
  if (key === 'diaspora') {
    void router.push('/diaspora');
    return;
  }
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
       transition, instant swap. -->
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
        <HomeHeroCarousel v-if="heroSlides.length" :slides="heroSlides" />

        <HomeQuickNav
          :rewards-count="rewardsCount"
          :shortlist-count="shortlistCount"
          :wishlist-count="wishlistCount"
          :measurements-missing="measurementsMissing"
        />

        <HomeFlashSaleBanner
          v-if="flashSaleCollection"
          :to="`/c/${flashSaleCollection.slug}`"
          :products="flashSaleProducts"
          :loading="loadingTrending"
          :expires-at="flashSaleExpiresAt"
        />

        <!-- Diaspora market entry, high on the page (right under the quick
             nav and any flash sale) so it is seen without scrolling far:
             Winter / Summer photo tiles into the market. -->
        <HomeDiasporaPromo />

        <HomeTailorsRail :tailors="tailors" :loading="loadingTailors" @select="goToTailor" />

        <HomeDesignsRail
          title="Trending designs"
          link="/c/trending-designs"
          link-label="Explore ›"
          key-prefix="trending"
          :designs="designsWithBookmark"
          :loading="loadingTrending"
          @select="goToDesign"
        />

        <HomeFabricsRail :fabrics="fabrics" :loading="loadingFabrics" @select="goToFabric" />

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

        <HomeSewPostsRail :posts="sewPosts" :loading="loadingSewPosts" @select="goToPost" />

        <!-- "More to love", mixed marketplace feed at the tail of the
             Explore tab. No `kind` prop so the grid pulls across every
             category. -->
        <HomeExplore title="More to love" />
      </template>
    </div>
  </PullToRefresh>
</template>
