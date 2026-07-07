<script setup lang="ts">
// Tailor-facing catalog detail — the read path for "My listings" catalogs
// (tap-through from the mosaic card). Carousel over the catalog imagery,
// engagement stats (views / bookmarks / designs), then the designs inside
// the catalog split premium vs public. Management actions live in the ⋯
// menu; Edit keeps its own page.
defineOptions({ name: 'TailorCatalogDetailPage' });
import { computed, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useRequest } from '@/services/alova';
import TailorTopBar from '@/components/tailor/TailorTopBar.vue';
import TailorListingMenu from '@/components/tailor/TailorListingMenu.vue';
import TailorImageCarousel, {
  type CarouselSlide,
} from '@/components/tailor/TailorImageCarousel.vue';
import TailorDesignTile from '@/components/tailor/TailorDesignTile.vue';
import TailorSheet from '@/components/tailor/TailorSheet.vue';
import TIcon from '@/components/tailor/icons/TIcon.vue';
import { catalogsApi } from '@/services/api/catalogs';
import { designsApi } from '@/services/api/designs';
import { useAuthStore } from '@/stores/auth';
import { useUiStore } from '@/stores/ui';
import { useTailorListingsLocal } from '@/stores/tailor-listings-local';
import { isDemoEmail, DEMO_TAILOR_CATALOGS, DEMO_TAILOR_DESIGNS } from '@/utils/demo-account';
import { designImage } from '@/utils/images';
import { formatCount } from '@/utils/format';
import type { Design } from '@/types/domain';

const route = useRoute();
const router = useRouter();
const auth = useAuthStore();
const ui = useUiStore();
const local = useTailorListingsLocal();

const id = computed(() => String(route.params.id ?? ''));

// DEMO-ONLY: resolve from the seeded shop window for the screenshot account
// (see utils/demo-account); real accounts fetch the API detail.
const isDemo = isDemoEmail(auth.authUser?.email);

const { data: detailRes, loading: loadingCatalog } = useRequest(
  () => catalogsApi.detail(id.value),
  { immediate: !isDemo },
);
const { data: designsRes, loading: loadingDesigns } = useRequest(
  () => designsApi.inCatalog(id.value, { perPage: 50 }),
  { immediate: !isDemo },
);

const catalog = computed(() =>
  isDemo
    ? (DEMO_TAILOR_CATALOGS.find((c) => c.id === id.value) ?? null)
    : (detailRes.value?.catalog ?? null),
);
const designs = computed<Design[]>(() => {
  const list = isDemo
    ? DEMO_TAILOR_DESIGNS.filter((d) => d.catalogId === id.value)
    : (designsRes.value?.data ?? []);
  return list.filter((d) => !local.isDeleted('design', d.id) && !local.isArchived('design', d.id));
});
const loading = computed(() => !isDemo && (loadingCatalog.value || loadingDesigns.value));

// Carousel slides — uploaded media when present, otherwise the same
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
  const cover: CarouselSlide = isImage(sw[0])
    ? { src: sw[0]! }
    : { src: designImage(`cover-${c.id}`), tint: sw[0] };
  const previews: CarouselSlide[] = Array.from({ length: 4 }, (_, k) => {
    const i = k + 1;
    return isImage(sw[i]) ? { src: sw[i]! } : { src: designImage(`cat-${c.id}-${i}`), tint: sw[i] };
  });
  return [cover, ...previews];
});

const premiumDesigns = computed(() => designs.value.filter((d) => d.isPremium));
const publicDesigns = computed(() => designs.value.filter((d) => !d.isPremium));

const archived = computed(() => local.isArchived('catalog', id.value));

// ─── Management actions (catalog only — design actions live on the
//     design detail page) ───────────────────────────────────────────
const showDeleteConfirm = ref(false);

function editCatalog() {
  void router.push(`/tailor/listings/catalogs/${id.value}/edit`);
}
function archiveCatalog() {
  local.archive('catalog', id.value);
  ui.toast('Catalog archived', 'success');
}
function unarchiveCatalog() {
  local.unarchive('catalog', id.value);
  ui.toast('Catalog restored', 'success');
}
function confirmDelete() {
  local.remove('catalog', id.value);
  showDeleteConfirm.value = false;
  ui.toast('Catalog deleted', 'success');
  router.back();
}

function openDesign(d: Design) {
  void router.push(`/tailor/listings/designs/${d.id}`);
}
</script>

<template>
  <TailorTopBar :title="catalog?.name ?? 'Catalog'" to="/tailor/listings">
    <template #actions>
      <TailorListingMenu
        v-if="catalog"
        :archived="archived"
        @edit="editCatalog"
        @archive="archiveCatalog"
        @unarchive="unarchiveCatalog"
        @delete="showDeleteConfirm = true"
      />
    </template>
  </TailorTopBar>

  <!-- Loading — mirror the final geometry -->
  <div v-if="loading" class="px-5 pt-4 pb-8">
    <div class="tui-skeleton aspect-[4/5] rounded-2xl" />
    <div class="tui-skeleton h-5 w-1/2 mt-4" />
    <div class="tui-skeleton h-16 w-full mt-4 rounded-2xl" />
    <div class="grid grid-cols-2 gap-4 mt-6">
      <div v-for="i in 2" :key="i" class="tui-skeleton aspect-[4/5] rounded-2xl" />
    </div>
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
    <div class="px-5 pt-4">
      <TailorImageCarousel :slides="slides" :alt="catalog.name" />
    </div>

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

    <!-- Designs, premium vs public -->
    <section class="px-5 pt-6 pb-8">
      <div v-if="!designs.length" class="flex flex-col items-center text-center py-10">
        <div class="w-16 h-16 rounded-[20px] bg-tui-panel grid place-items-center text-tui-mute">
          <TIcon name="hanger" :size="28" />
        </div>
        <h2 class="tui-h2 mt-4">No designs in this catalog</h2>
        <p class="tui-body mt-1 max-w-[260px]">Add a design and file it under this catalog.</p>
        <button
          type="button"
          class="tui-btn tui-btn-primary tui-btn-md mt-4"
          @click="router.push('/tailor/listings/designs/new')"
        >
          Add a design
        </button>
      </div>

      <template v-else>
        <template v-if="premiumDesigns.length">
          <div class="flex items-baseline justify-between pb-3">
            <h2 class="tui-h2">Premium designs</h2>
            <span class="tui-cap tabular-nums">{{ premiumDesigns.length }}</span>
          </div>
          <div class="grid grid-cols-2 gap-4">
            <TailorDesignTile
              v-for="d in premiumDesigns"
              :key="d.id"
              :design="d"
              @click="openDesign(d)"
            />
          </div>
        </template>

        <template v-if="publicDesigns.length">
          <div
            :class="['flex items-baseline justify-between pb-3', premiumDesigns.length && 'pt-6']"
          >
            <h2 class="tui-h2">Public designs</h2>
            <span class="tui-cap tabular-nums">{{ publicDesigns.length }}</span>
          </div>
          <div class="grid grid-cols-2 gap-4">
            <TailorDesignTile
              v-for="d in publicDesigns"
              :key="d.id"
              :design="d"
              @click="openDesign(d)"
            />
          </div>
        </template>
      </template>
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
