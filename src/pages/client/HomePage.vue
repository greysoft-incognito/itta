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
import type { Client, Design, FashionId, MarketKind, Tailor } from '@/types/domain';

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
  data: tailorsRes,
  loading: loadingTailors,
  send: refreshTailors,
} = useRequest(() => tailorsApi.list({ filter: 'top', perPage: 12 }), { immediate: true });

// Stub tailors for the "Top tailors near you" rail while backend hasn't
// shipped `/tailors`. Real API data (when it arrives) merges in alongside
// the stub — when backend lands and we want stub-free, delete the
// STUB_TAILORS const + the spread in `tailors`.
const STUB_TAILORS: Tailor[] = [
  {
    id: 'stub-tailor-1',
    fashionId: 'ITT-U-TND1' as FashionId,
    username: 'tundedesigns',
    name: 'Tunde Designs',
    email: 'tunde@itta.demo.ng',
    role: 'tailor',
    avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300',
    location: 'Yaba, Lagos',
    createdAt: '2025-02-10T10:00:00.000Z',
    specialisms: ['Agbada', 'Senator', 'Suit'],
    tailorType: 'tailor',
    bio: 'Bespoke menswear with sharp edges.',
    rating: 4.9,
    reviewCount: 184,
    completedJobs: 312,
    avgTurnaroundDays: 8,
    startingPrice: 45_000,
    proSubscriber: true,
    online: true,
    reliabilityScore: 97,
    followerCount: 2_140,
    verifiedTier: 2,
  },
  {
    id: 'stub-tailor-2',
    fashionId: 'ITT-U-ASH2' as FashionId,
    username: 'aishabridal',
    name: 'Aisha Bridal Studio',
    email: 'aisha@itta.demo.ng',
    role: 'tailor',
    avatarUrl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=300',
    location: 'Ikoyi, Lagos',
    createdAt: '2024-11-05T10:00:00.000Z',
    specialisms: ['Gown', 'Bridal', 'Aso-Oke'],
    tailorType: 'designer',
    bio: 'Bridal and evening wear, hand-finished.',
    rating: 4.8,
    reviewCount: 96,
    completedJobs: 142,
    avgTurnaroundDays: 14,
    startingPrice: 95_000,
    proSubscriber: true,
    online: false,
    reliabilityScore: 93,
    followerCount: 1_580,
    verifiedTier: 2,
  },
  {
    id: 'stub-tailor-3',
    fashionId: 'ITT-U-OWB3' as FashionId,
    username: 'owambethreads',
    name: 'Owambe Threads',
    email: 'owambe@itta.demo.ng',
    role: 'tailor',
    avatarUrl: 'https://images.unsplash.com/photo-1564564321837-a57b7070ac4f?w=300',
    location: 'Surulere, Lagos',
    createdAt: '2025-01-20T10:00:00.000Z',
    specialisms: ['Aso-Oke', 'Iro & Buba', 'Gele'],
    tailorType: 'tailor',
    bio: 'Traditional & owambe wear, woven to order.',
    rating: 4.7,
    reviewCount: 68,
    completedJobs: 110,
    avgTurnaroundDays: 12,
    startingPrice: 35_000,
    proSubscriber: false,
    online: true,
    reliabilityScore: 91,
    followerCount: 870,
    verifiedTier: 1,
  },
  {
    id: 'stub-tailor-4',
    fashionId: 'ITT-U-CHM4' as FashionId,
    username: 'chimaclassics',
    name: 'Chima Classics',
    email: 'chima@itta.demo.ng',
    role: 'tailor',
    avatarUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=300',
    location: 'Lekki, Lagos',
    createdAt: '2025-03-12T10:00:00.000Z',
    specialisms: ['Suit', 'Blazer', 'Shirt'],
    tailorType: 'tailor',
    bio: 'Italian-cut suits for the modern man.',
    rating: 4.9,
    reviewCount: 122,
    completedJobs: 198,
    avgTurnaroundDays: 9,
    startingPrice: 60_000,
    proSubscriber: true,
    online: false,
    reliabilityScore: 95,
    followerCount: 1_330,
    verifiedTier: 2,
  },
  {
    id: 'stub-tailor-5',
    fashionId: 'ITT-U-LRN5' as FashionId,
    username: 'larenroyale',
    name: "L'Aren Royale",
    email: 'laren@itta.demo.ng',
    role: 'tailor',
    avatarUrl: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=300',
    location: 'Victoria Island, Lagos',
    createdAt: '2024-09-15T10:00:00.000Z',
    specialisms: ['Kaftan', 'Cocktail Dress', 'Editorial'],
    tailorType: 'stylist',
    bio: 'Editorial pieces, red-carpet ready.',
    rating: 5.0,
    reviewCount: 54,
    completedJobs: 78,
    avgTurnaroundDays: 16,
    startingPrice: 120_000,
    proSubscriber: true,
    online: true,
    reliabilityScore: 99,
    followerCount: 2_900,
    verifiedTier: 2,
  },
];

const tailors = computed(() => [...(tailorsRes.value?.data ?? []), ...STUB_TAILORS]);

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
    refreshTailors(),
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

function goToTailor(id: string) {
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

        <HomeTailorsRail
          :tailors="tailors"
          :loading="loadingTailors"
          @select="goToTailor"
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

