<script setup lang="ts">
// Tailor-facing design detail — the read path for "My listings" designs
// (tap-through from the grid tile). Carousel over the design imagery,
// price + premium standing, engagement stats (views / bookmarks / sold),
// and the catalog it files under. Management actions live in the ⋯ menu;
// Edit keeps its own page.
defineOptions({ name: 'TailorDesignDetailPage' });
import { computed, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useRequest } from '@/services/alova';
import TailorTopBar from '@/components/tailor/TailorTopBar.vue';
import TailorListingMenu from '@/components/tailor/TailorListingMenu.vue';
import TailorImageCarousel, {
  type CarouselSlide,
} from '@/components/tailor/TailorImageCarousel.vue';
import TailorSheet from '@/components/tailor/TailorSheet.vue';
import TIcon from '@/components/tailor/icons/TIcon.vue';
import { designsApi } from '@/services/api/designs';
import { useAuthStore } from '@/stores/auth';
import { useUiStore } from '@/stores/ui';
import { useTailorListingsLocal } from '@/stores/tailor-listings-local';
import { isDemoEmail, DEMO_TAILOR_CATALOGS, DEMO_TAILOR_DESIGNS } from '@/utils/demo-account';
import { designImage } from '@/utils/images';
import { formatCount, formatNaira } from '@/utils/format';

const route = useRoute();
const router = useRouter();
const auth = useAuthStore();
const ui = useUiStore();
const local = useTailorListingsLocal();

const id = computed(() => String(route.params.id ?? ''));

// DEMO-ONLY: resolve from the seeded shop window for the screenshot account
// (see utils/demo-account); real accounts fetch the API detail.
const isDemo = isDemoEmail(auth.authUser?.email);

const { data: detailRes, loading: loadingDesign } = useRequest(() => designsApi.detail(id.value), {
  immediate: !isDemo,
});

const design = computed(() =>
  isDemo ? (DEMO_TAILOR_DESIGNS.find((d) => d.id === id.value) ?? null) : (detailRes.value ?? null),
);
const loading = computed(() => !isDemo && loadingDesign.value);

// Catalog name resolves from the demo shop window; real accounts fall back
// to a generic label (GET /designs/:id doesn't embed the catalog).
const catalogName = computed(() => {
  const cid = design.value?.catalogId;
  if (!cid) return null;
  return DEMO_TAILOR_CATALOGS.find((c) => c.id === cid)?.name ?? null;
});

// Carousel slides — the uploaded gallery when present; otherwise three
// seeded fallbacks so the carousel is browsable for legacy/demo designs.
const slides = computed<CarouselSlide[]>(() => {
  const d = design.value;
  if (!d) return [];
  if (d.images?.length) return d.images.map((src) => ({ src }));
  if (d.imageUrl) return [{ src: d.imageUrl }];
  return [
    { src: designImage(`design-${d.id}`) },
    { src: designImage(`design-${d.id}-2`) },
    { src: designImage(`design-${d.id}-3`) },
  ];
});

const archived = computed(() => local.isArchived('design', id.value));

// ─── Management actions ─────────────────────────────────────────────
const showDeleteConfirm = ref(false);

function editDesign() {
  void router.push(`/tailor/listings/designs/${id.value}/edit`);
}
function archiveDesign() {
  local.archive('design', id.value);
  ui.toast('Design archived', 'success');
}
function unarchiveDesign() {
  local.unarchive('design', id.value);
  ui.toast('Design restored', 'success');
}
function confirmDelete() {
  local.remove('design', id.value);
  showDeleteConfirm.value = false;
  ui.toast('Design deleted', 'success');
  router.back();
}
</script>

<template>
  <TailorTopBar :title="design?.title ?? 'Design'" to="/tailor/listings">
    <template #actions>
      <TailorListingMenu
        v-if="design"
        :archived="archived"
        @edit="editDesign"
        @archive="archiveDesign"
        @unarchive="unarchiveDesign"
        @delete="showDeleteConfirm = true"
      />
    </template>
  </TailorTopBar>

  <!-- Loading — mirror the final geometry -->
  <div v-if="loading" class="px-5 pt-4 pb-8">
    <div class="tui-skeleton aspect-[4/5] rounded-2xl" />
    <div class="tui-skeleton h-5 w-2/3 mt-4" />
    <div class="tui-skeleton h-5 w-1/3 mt-2" />
    <div class="tui-skeleton h-16 w-full mt-4 rounded-2xl" />
  </div>

  <div v-else-if="!design" class="flex flex-col items-center text-center px-5 py-16">
    <div class="w-16 h-16 rounded-[20px] bg-tui-panel grid place-items-center text-tui-mute">
      <TIcon name="hanger" :size="28" />
    </div>
    <h2 class="tui-h2 mt-4">Design not found</h2>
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
      <TailorImageCarousel :slides="slides" :alt="design.title" />
    </div>

    <!-- Identity row -->
    <header class="px-5 pt-4 flex items-center gap-2 flex-wrap">
      <h1 class="tui-h1 min-w-0 flex-1 truncate">{{ design.title }}</h1>
      <span
        :class="['tui-chip shrink-0', design.isPremium ? 'tui-chip-accent' : 'tui-chip-neutral']"
      >
        {{ design.isPremium ? 'Premium' : 'Public' }}
      </span>
      <span v-if="archived" class="tui-chip tui-chip-neutral shrink-0">Archived</span>
    </header>
    <div class="px-5 mt-1 flex items-center gap-3">
      <span class="tui-h2 tabular-nums">{{ formatNaira(design.price) }}</span>
      <span v-if="design.rating" class="tui-cap inline-flex items-center gap-1 tabular-nums">
        <TIcon name="star" :size="12" />
        {{ design.rating.toFixed(1) }}
        <template v-if="design.reviewCount">({{ design.reviewCount }})</template>
      </span>
      <span class="tui-cap tabular-nums">{{ design.fashionId }}</span>
    </div>

    <!-- Engagement stats -->
    <div class="px-5 pt-4">
      <div class="bg-tui-panel rounded-2xl grid grid-cols-3 divide-x divide-tui-line/60">
        <div class="py-3 text-center">
          <div class="flex items-center justify-center gap-1.5 text-tui-ink">
            <TIcon name="eye" :size="16" class="text-tui-mute" />
            <span class="text-base leading-[22px] font-bold tabular-nums">
              {{ formatCount(design.viewCount ?? 0) }}
            </span>
          </div>
          <div class="tui-cap mt-0.5">Views</div>
        </div>
        <div class="py-3 text-center">
          <div class="flex items-center justify-center gap-1.5 text-tui-ink">
            <TIcon name="bookmark" :size="16" class="text-tui-mute" />
            <span class="text-base leading-[22px] font-bold tabular-nums">
              {{ formatCount(design.bookmarkCount ?? 0) }}
            </span>
          </div>
          <div class="tui-cap mt-0.5">Bookmarks</div>
        </div>
        <div class="py-3 text-center">
          <div class="flex items-center justify-center gap-1.5 text-tui-ink">
            <TIcon name="bag" :size="16" class="text-tui-mute" />
            <span class="text-base leading-[22px] font-bold tabular-nums">
              {{ formatCount(design.soldCount ?? 0) }}
            </span>
          </div>
          <div class="tui-cap mt-0.5">Sold</div>
        </div>
      </div>
    </div>

    <!-- Catalog it files under -->
    <div v-if="design.catalogId" class="px-5 pt-4 pb-8">
      <button
        type="button"
        class="tui-card w-full flex items-center gap-3 text-left hover:bg-tui-panel transition-colors"
        @click="router.push(`/tailor/listings/catalogs/${design.catalogId}`)"
      >
        <span
          class="w-10 h-10 rounded-xl bg-tui-accent/5 grid place-items-center text-tui-accent shrink-0"
        >
          <TIcon name="grid" :size="20" />
        </span>
        <span class="min-w-0 flex-1">
          <span class="tui-cap block">In catalog</span>
          <span class="block text-sm leading-5 font-semibold text-tui-ink truncate">
            {{ catalogName ?? 'View catalog' }}
          </span>
        </span>
        <TIcon name="chevron-right" :size="16" class="text-tui-mute shrink-0" />
      </button>
    </div>
  </template>

  <!-- Delete confirm -->
  <TailorSheet
    v-model="showDeleteConfirm"
    :title="`Delete ${design?.title ?? 'design'}?`"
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
