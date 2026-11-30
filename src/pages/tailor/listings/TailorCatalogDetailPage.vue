<script setup lang="ts">
// Tailor-facing catalog detail, the read path for "My listings" catalogs
// (tap-through from the mosaic card). Focused on the clicked catalog ONLY:
// full-bleed hero carousel that takes the header (back + ⋯ float on it),
// then title, engagement stats, and the description. Management actions
// live in the ⋯ menu; Edit keeps its own page.
defineOptions({ name: 'TailorCatalogDetailPage' });
import { computed, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useRequest } from '@/services/alova';
import TailorListingMenu from '@/components/tailor/TailorListingMenu.vue';
import TailorImageCarousel, {
  type CarouselSlide,
} from '@/components/tailor/TailorImageCarousel.vue';
import TailorSheet from '@/components/tailor/TailorSheet.vue';
import TIcon from '@/components/tailor/icons/TIcon.vue';
import { catalogsApi } from '@/services/api/catalogs';
import { useAuthStore } from '@/stores/auth';
import { useListingLifecycle } from '@/composables/useListingLifecycle';
import { useTailorListingsLocal } from '@/stores/tailor-listings-local';
import { isDemoEmail, DEMO_TAILOR_CATALOGS } from '@/utils/demo-account';
import { designImage } from '@/utils/images';
import { formatCount } from '@/utils/format';

const route = useRoute();
const router = useRouter();
const auth = useAuthStore();
const local = useTailorListingsLocal();

const id = computed(() => String(route.params.id ?? ''));

// DEMO-ONLY: resolve from the seeded shop window for the screenshot account
// (see utils/demo-account); real accounts fetch the API detail.
const isDemo = isDemoEmail(auth.authUser?.email);

const { data: detailRes, loading: loadingCatalog } = useRequest(
  () => catalogsApi.detail(id.value),
  { immediate: !isDemo },
);

const catalog = computed(() =>
  isDemo
    ? (DEMO_TAILOR_CATALOGS.find((c) => c.id === id.value) ?? null)
    : (detailRes.value?.catalog ?? null),
);
const loading = computed(() => !isDemo && loadingCatalog.value);

// Carousel slides, uploaded media when present, otherwise the same
// cover + 4 previews the mosaic card shows (legacy gradient swatches
// become tints over seeded fallback imagery).
function isImage(value: string | undefined): boolean {
  return !!value && /^https?:|^\/|^data:/.test(value);
}
const slides = computed<CarouselSlide[]>(() => {
  const c = catalog.value;
  if (!c) return [];
  if (c.previewMedia?.length) return c.previewMedia.map((m) => ({ src: m.url }));
  const sw = c.previewSwatches ?? [];
  // Only the tailor's own pictures. The carousel used to be padded out to
  // five slides with stock photos, which put strangers' outfits in the
  // tailor's catalog.
  const own: CarouselSlide[] = sw.filter(isImage).map((src) => ({ src }));
  if (own.length) return own;
  // Nothing uploaded at all: one placeholder slide so the page keeps its hero.
  return [{ src: designImage(`cover-${c.id}`), tint: sw[0] }];
});

// Generic fallback so the description section always reads populated
// until the backend carries real copy.
const description = computed(
  () =>
    catalog.value?.description ??
    'Made-to-measure pieces from this studio. Every order starts from your saved measurements, with finished seams throughout and a fit adjustment window after delivery.',
);

const archived = computed(() => local.isArchived('catalog', id.value));

// Back matches the shell rule: pop history when it exists, listings as
// the deep-link fallback.
function goBack() {
  const back = (window.history.state as Record<string, unknown> | null)?.back;
  if (typeof back === 'string' && back) router.back();
  else void router.push('/tailor/listings');
}

// ─── Management actions ─────────────────────────────────────────────
const showDeleteConfirm = ref(false);

function editCatalog() {
  void router.push(`/tailor/listings/catalogs/${id.value}/edit`);
}
const lifecycle = useListingLifecycle();

function archiveCatalog() {
  void lifecycle.archive('catalog', id.value);
}
function unarchiveCatalog() {
  void lifecycle.unarchive('catalog', id.value);
}
async function confirmDelete() {
  const done = await lifecycle.remove('catalog', id.value);
  showDeleteConfirm.value = false;
  if (done) router.back();
}
</script>

<template>
  <!-- ═══ Hero: full-bleed carousel that IS the header, the floating
       back + ⋯ actions sit on the imagery. ═══ -->
  <div class="relative">
    <div
      class="absolute inset-x-0 z-20 px-4 flex items-center justify-between pointer-events-none"
      style="top: max(12px, env(safe-area-inset-top))"
    >
      <button
        type="button"
        class="w-10 h-10 rounded-full bg-tui-ink/50 text-white backdrop-blur-sm grid place-items-center pointer-events-auto"
        aria-label="Back"
        @click="goBack"
      >
        <TIcon name="arrow-left" :size="20" />
      </button>
      <TailorListingMenu
        v-if="catalog"
        class="pointer-events-auto"
        variant="overlay"
        :archived="archived"
        @edit="editCatalog"
        @archive="archiveCatalog"
        @unarchive="unarchiveCatalog"
        @delete="showDeleteConfirm = true"
      />
    </div>

    <TailorImageCarousel
      v-if="catalog"
      :slides="slides"
      :alt="catalog.name"
      rounded="rounded-none"
    />
    <div v-else-if="loading" class="tui-skeleton aspect-[4/5] !rounded-none" />
  </div>

  <!-- Loading body -->
  <div v-if="loading" class="px-5 pt-4 pb-8">
    <div class="tui-skeleton h-5 w-1/2" />
    <div class="tui-skeleton h-16 w-full mt-4 rounded-2xl" />
    <div class="tui-skeleton h-3 w-full mt-6" />
    <div class="tui-skeleton h-3 w-2/3 mt-2" />
  </div>

  <div v-else-if="!catalog" class="flex flex-col items-center text-center px-5 py-16">
    <div class="w-16 h-16 rounded-[20px] bg-tui-panel grid place-items-center text-tui-mute">
      <TIcon name="grid" :size="28" />
    </div>
    <h2 class="tui-h2 mt-4">Catalog not found</h2>
    <p class="tui-body mt-1 max-w-[260px]">It may have been removed.</p>
    <button
      type="button"
      class="tui-btn tui-btn-ghost tui-btn-md mt-2"
      @click="router.push('/tailor/listings')"
    >
      Back to listings
    </button>
  </div>

  <template v-else>
    <!-- Identity row -->
    <header class="px-5 pt-4 flex items-center gap-2 flex-wrap">
      <h1 class="tui-h1 min-w-0 flex-1 truncate">{{ catalog.name }}</h1>
      <span
        :class="[
          'tui-chip shrink-0',
          catalog.visibility === 'premium' ? 'tui-chip-accent' : 'tui-chip-neutral',
        ]"
      >
        {{ catalog.visibility === 'premium' ? 'Premium' : 'Public' }}
      </span>
      <span v-if="archived" class="tui-chip tui-chip-neutral shrink-0">Archived</span>
    </header>
    <p class="px-5 tui-cap tabular-nums mt-1">{{ catalog.fashionId }}</p>

    <!-- Engagement stats -->
    <div class="px-5 pt-4">
      <div class="bg-tui-panel rounded-2xl grid grid-cols-3 divide-x divide-tui-line/60">
        <div class="py-3 text-center">
          <div class="flex items-center justify-center gap-1.5 text-tui-ink">
            <TIcon name="eye" :size="16" class="text-tui-mute" />
            <span class="text-base leading-[22px] font-bold tabular-nums">
              {{ formatCount(catalog.viewCount ?? 0) }}
            </span>
          </div>
          <div class="tui-cap mt-0.5">Views</div>
        </div>
        <div class="py-3 text-center">
          <div class="flex items-center justify-center gap-1.5 text-tui-ink">
            <TIcon name="bookmark" :size="16" class="text-tui-mute" />
            <span class="text-base leading-[22px] font-bold tabular-nums">
              {{ formatCount(catalog.bookmarkCount ?? 0) }}
            </span>
          </div>
          <div class="tui-cap mt-0.5">Bookmarks</div>
        </div>
        <div class="py-3 text-center">
          <div class="flex items-center justify-center gap-1.5 text-tui-ink">
            <TIcon name="hanger" :size="16" class="text-tui-mute" />
            <span class="text-base leading-[22px] font-bold tabular-nums">
              {{ catalog.designCount }}
            </span>
          </div>
          <div class="tui-cap mt-0.5">Designs</div>
        </div>
      </div>
    </div>

    <!-- Description -->
    <section class="px-5 pt-6 pb-8">
      <h2 class="tui-h2">Description</h2>
      <p class="tui-body mt-2">{{ description }}</p>
    </section>
  </template>

  <!-- Delete confirm -->
  <TailorSheet
    v-model="showDeleteConfirm"
    :title="`Delete ${catalog?.name ?? 'catalog'}?`"
    sub="This permanently removes it from your shop window."
  >
    <div class="flex gap-3">
      <button
        type="button"
        class="tui-btn tui-btn-secondary tui-btn-lg flex-1"
        @click="showDeleteConfirm = false"
      >
        Cancel
      </button>
      <button type="button" class="tui-btn tui-btn-danger tui-btn-lg flex-1" @click="confirmDelete">
        Delete
      </button>
    </div>
  </TailorSheet>
</template>
