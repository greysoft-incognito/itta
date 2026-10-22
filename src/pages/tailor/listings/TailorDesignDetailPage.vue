<script setup lang="ts">
// Tailor-facing design detail, the read path for "My listings" designs
// (tap-through from the grid tile). Focused on the clicked design ONLY:
// full-bleed hero carousel that takes the header (back + ⋯ float on it),
// then title + price, engagement stats, and the description. Management
// actions live in the ⋯ menu; Edit keeps its own page.
defineOptions({ name: 'TailorDesignDetailPage' });
import { computed, ref } from 'vue';
import { RouterLink, useRoute, useRouter } from 'vue-router';
import { useRequest } from '@/services/alova';
import TailorListingMenu from '@/components/tailor/TailorListingMenu.vue';
import TailorImageCarousel, {
  type CarouselSlide,
} from '@/components/tailor/TailorImageCarousel.vue';
import TailorSheet from '@/components/tailor/TailorSheet.vue';
import TIcon from '@/components/tailor/icons/TIcon.vue';
import { designsApi } from '@/services/api/designs';
import { promotionsApi } from '@/services/api/promotions';
import { useAuthStore } from '@/stores/auth';
import { useUiStore } from '@/stores/ui';
import { useListingLifecycle } from '@/composables/useListingLifecycle';
import { useTailorListingsLocal } from '@/stores/tailor-listings-local';
import { isDemoEmail, DEMO_TAILOR_DESIGNS } from '@/utils/demo-account';
import { designImage } from '@/utils/images';
import { formatCount, formatNaira } from '@/utils/format';
import { toastUserError } from '@/utils/user-error';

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

// Carousel slides, the uploaded gallery when present; otherwise three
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

// Generic fallback so the description section always reads populated
// until the backend carries real copy.
const description = computed(
  () =>
    design.value?.description ??
    'Made to measure in your choice of fabric. Finished seams throughout, lined where it matters, and delivered ready to wear, with a fit adjustment window after delivery.',
);

const archived = computed(() => local.isArchived('design', id.value));

// Back matches the shell rule: pop history when it exists, listings as
// the deep-link fallback.
function goBack() {
  const back = (window.history.state as Record<string, unknown> | null)?.back;
  if (typeof back === 'string' && back) router.back();
  else void router.push('/tailor/listings');
}

// ─── Management actions ─────────────────────────────────────────────
const showDeleteConfirm = ref(false);

function editDesign() {
  void router.push(`/tailor/listings/designs/${id.value}/edit`);
}
// Lifecycle now hits the real endpoints and degrades honestly when they
// aren't there (see useListingLifecycle) — this used to toast "Design
// deleted" while only writing to localStorage.
const lifecycle = useListingLifecycle();

function archiveDesign() {
  void lifecycle.archive('design', id.value);
}
function unarchiveDesign() {
  void lifecycle.unarchive('design', id.value);
}
// ─── Promotion ─────────────────────────────────────────────────────
// A 7-day boost from the plan's monthly slots (limit null = unlimited,
// 0 = the plan has none). The list covers this calendar month only.
const { data: promotionsData, send: refreshPromotions } = useRequest(() => promotionsApi.mine(), {
  immediate: !isDemo,
});

const slots = computed(() => promotionsData.value?.slots ?? null);
const activePromotion = computed(() => {
  const list = promotionsData.value?.promotions ?? [];

  return list.find((p) => p.promotableId === id.value && p.active) ?? null;
});
// The design resource also flags `promoted` (covers a promotion started
// last month, which /me/promotions doesn't list).
const promoted = computed(() => {
  if (activePromotion.value) {
    return true;
  }
  return Boolean(design.value?.promoted);
});
const noSlotsOnPlan = computed(() => slots.value?.limit === 0);
const slotsLeft = computed(() => {
  const s = slots.value;
  if (!s) {
    return false;
  }

  return s.limit === null || s.used < s.limit;
});
const slotsLabel = computed(() => {
  const s = slots.value;
  if (!s) {
    return '';
  }
  if (s.limit === null) {
    return `${s.used} used this month · Unlimited`;
  }

  return `${s.used} of ${s.limit} slots used this month`;
});
const promotionEnds = computed(() => {
  const ends = activePromotion.value?.endsAt;
  if (!ends) {
    return '';
  }

  return new Date(ends).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
});

const { send: doPromote, loading: promoting } = useRequest(
  (designId: string) => promotionsApi.create(designId),
  { immediate: false },
);
const { send: doEndPromotion, loading: endingPromotion } = useRequest(
  (promotionId: string) => promotionsApi.end(promotionId),
  { immediate: false },
);

async function promoteDesign() {
  if (promoting.value) {
    return;
  }
  try {
    await doPromote(id.value);
    ui.toast('Promoted for 7 days', 'success');
  } catch (err) {
    toastUserError(ui, err, 'Could not promote this design');
  }
  await refreshPromotions();
}

async function endPromotion() {
  const promotion = activePromotion.value;
  if (!promotion || endingPromotion.value) {
    return;
  }
  if (!window.confirm('End this promotion now? The slot stays used for this month.')) {
    return;
  }
  try {
    await doEndPromotion(promotion.id);
    ui.toast('Promotion ended', 'success');
  } catch (err) {
    toastUserError(ui, err, 'Could not end the promotion');
  }
  await refreshPromotions();
}

async function confirmDelete() {
  const done = await lifecycle.remove('design', id.value);
  showDeleteConfirm.value = false;
  // Only leave the page if the delete actually took effect.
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
        v-if="design"
        class="pointer-events-auto"
        variant="overlay"
        :archived="archived"
        @edit="editDesign"
        @archive="archiveDesign"
        @unarchive="unarchiveDesign"
        @delete="showDeleteConfirm = true"
      />
    </div>

    <TailorImageCarousel
      v-if="design"
      :slides="slides"
      :alt="design.title"
      rounded="rounded-none"
    />
    <div v-else-if="loading" class="tui-skeleton aspect-[4/5] !rounded-none" />
  </div>

  <!-- Loading body -->
  <div v-if="loading" class="px-5 pt-4 pb-8">
    <div class="tui-skeleton h-5 w-2/3" />
    <div class="tui-skeleton h-5 w-1/3 mt-2" />
    <div class="tui-skeleton h-16 w-full mt-4 rounded-2xl" />
    <div class="tui-skeleton h-3 w-full mt-6" />
    <div class="tui-skeleton h-3 w-2/3 mt-2" />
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
    <!-- Identity row -->
    <header class="px-5 pt-4 flex items-center gap-2 flex-wrap">
      <h1 class="tui-h1 min-w-0 flex-1 truncate">{{ design.title }}</h1>
      <span
        :class="['tui-chip shrink-0', design.isPremium ? 'tui-chip-accent' : 'tui-chip-neutral']"
      >
        {{ design.isPremium ? 'Premium' : 'Public' }}
      </span>
      <span v-if="archived" class="tui-chip tui-chip-neutral shrink-0">Archived</span>
      <span v-if="promoted" class="tui-chip tui-chip-ok shrink-0">Promoted</span>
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

    <!-- Promotion: a 7-day boost to the top of discovery -->
    <section v-if="!isDemo && slots" class="px-5 pt-4">
      <div class="tui-card">
        <div class="flex items-center gap-3">
          <span
            class="w-10 h-10 rounded-xl bg-tui-accent/5 grid place-items-center text-tui-accent shrink-0"
          >
            <TIcon name="megaphone" :size="20" />
          </span>
          <div class="min-w-0 flex-1">
            <div class="text-sm leading-5 font-semibold text-tui-ink">
              {{ promoted ? 'Promoted' : 'Promote this design' }}
            </div>
            <div class="tui-cap tabular-nums">
              <template v-if="activePromotion">Until {{ promotionEnds }} · </template>
              {{ slotsLabel }}
            </div>
          </div>
        </div>

        <button
          v-if="activePromotion"
          type="button"
          class="tui-btn tui-btn-secondary tui-btn-md w-full mt-3"
          :disabled="endingPromotion"
          @click="endPromotion"
        >
          <span v-if="endingPromotion" class="tui-spin" />
          <template v-else>End promotion</template>
        </button>
        <p v-else-if="promoted" class="tui-cap mt-3">
          This design is in an active promotion window.
        </p>
        <p v-else-if="noSlotsOnPlan" class="tui-cap mt-3">
          Promotions put a design at the top of discovery for a week. Your plan doesn’t include
          promotion slots,
          <RouterLink to="/settings/subscription" class="font-semibold text-tui-accent">
            see plans
          </RouterLink>
          to add them.
        </p>
        <template v-else>
          <button
            type="button"
            class="tui-btn tui-btn-primary tui-btn-md w-full mt-3"
            :disabled="!slotsLeft || archived || promoting"
            @click="promoteDesign"
          >
            <span v-if="promoting" class="tui-spin" />
            <template v-else>Promote for 7 days</template>
          </button>
          <p v-if="archived" class="tui-cap mt-2">Unarchive the design to promote it.</p>
          <p v-else-if="!slotsLeft" class="tui-cap mt-2">
            You’ve used this month’s slots.
            <RouterLink to="/settings/subscription" class="font-semibold text-tui-accent">
              Upgrade
            </RouterLink>
            for more.
          </p>
        </template>
      </div>
    </section>

    <!-- Description -->
    <section class="px-5 pt-6 pb-8">
      <h2 class="tui-h2">Description</h2>
      <p class="tui-body mt-2">{{ description }}</p>
    </section>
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
