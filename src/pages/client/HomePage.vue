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
import HomeQuickNav from '@/components/domain/HomeQuickNav.vue';
import HomeRentalsPromo from '@/components/domain/HomeRentalsPromo.vue';
import HomeCreatorsRail from '@/components/domain/HomeCreatorsRail.vue';
import HomeDesignsRail from '@/components/domain/HomeDesignsRail.vue';
import HomeFabricsRail from '@/components/domain/HomeFabricsRail.vue';
import HomeSewPostsRail from '@/components/domain/HomeSewPostsRail.vue';
import CategoryHero from '@/components/domain/CategoryHero.vue';
import { enkayDesigns } from '@/data/enkay-stub';
import { heroSlides, marketSubCategories } from '@/data/landing-content';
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
import type { Client, Design, MarketKind } from '@/types/domain';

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
  <HomeTopBar />

  <HomeSearchTabs
    :tabs="HOME_TABS"
    :active-tab="activeTab"
    @select-tab="switchTab"
    @search="goToSearch"
  />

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
          :active-orders="activeOrders"
          :shortlist-count="shortlistCount"
          :wishlist-count="wishlistCount"
          :measurements-missing="measurementsMissing"
        />

        <HomeFlashSaleBanner
          to="/marketplace"
          :products="flashSaleProducts"
          :loading="loadingTrending"
        />

        <HomeRentalsPromo />

        <HomeCreatorsRail
          :creators="creators"
          :loading="loadingCreators"
          @select="goToCreator"
        />

        <HomeDesignsRail
          title="Trending designs"
          link="/marketplace"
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

        <HomeDesignsRail
          title="Picked for you"
          link="/marketplace"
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
