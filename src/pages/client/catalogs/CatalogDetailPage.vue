<script setup lang="ts">
import { computed } from 'vue';
import { RouterLink, useRoute, useRouter } from 'vue-router';
import { useRequest } from '@/services/alova';
import BackButton from '@/components/layout/BackButton.vue';
import DetailPageSkeleton from '@/components/skeletons/DetailPageSkeleton.vue';
import NotFoundState from '@/components/ui/NotFoundState.vue';
import AppAvatar from '@/components/ui/AppAvatar.vue';
import AppBadge from '@/components/ui/AppBadge.vue';
import FashionIdChip from '@/components/ui/FashionIdChip.vue';
import DesignCard from '@/components/domain/DesignCard.vue';
import { catalogsApi } from '@/services/api/catalogs';
import { tailorsApi } from '@/services/api/tailors';
import { designsApi } from '@/services/api/designs';
import { landscapeImage } from '@/utils/images';
import { filterByContentPref } from '@/utils/content-pref';
import { useAuthStore } from '@/stores/auth';
import type { Client } from '@/types/domain';

const route = useRoute();
const router = useRouter();

// Catalog: load on mount by route param. `detail()` now returns
// `{ catalog, tailor: null }` and THROWS on 404 (surfaced via `error`).
const {
  data: catalogResult,
  loading: catalogLoading,
  onSuccess: onCatalogSuccess,
} = useRequest(() => catalogsApi.detail(route.params.id as string), { immediate: true });

const catalog = computed(() => catalogResult.value?.catalog ?? null);

// Designs in the catalog, fired once the catalog resolves. `inCatalog` now
// returns a `Paginated<Design>` envelope, so unwrap `.data` for the template.
const { data: designsRes, send: loadDesigns } = useRequest(
  (catalogId: string) => designsApi.inCatalog(catalogId, { perPage: 24 }),
  { immediate: false },
);
const auth = useAuthStore();
const contentPref = computed(() => (auth.user as Client | null)?.contentGender ?? 'all');
const rawDesigns = computed(() => designsRes.value?.data ?? []);
const designs = computed(() => filterByContentPref(rawDesigns.value, contentPref.value));

// Tailor, the catalog route no longer embeds it, so resolve it by the owning
// tailor's handle once the catalog loads.
const { data: tailor, send: loadTailor } = useRequest(
  (handle: string) => tailorsApi.detailByHandle(handle),
  { immediate: false },
);

// Only the catalog gates the page; the tailor chip + its designs load
// independently and render when they arrive (a failed tailor lookup must NOT
// blank the catalog and its designs).
const loading = computed(() => catalogLoading.value);

onCatalogSuccess(({ data }) => {
  if (data?.catalog) {
    void loadDesigns(data.catalog.id);
    if (data.catalog.tailorUsername) void loadTailor(data.catalog.tailorUsername);
  }
});

const isPremium = computed(() => catalog.value?.visibility === 'premium');

function openDesign(id: string) {
  void router.push(`/designs/${id}`);
}
function viewTailor() {
  const c = tailor.value;
  if (!c) return;
  void router.push(c.username ? `/tailors/@${c.username}` : `/tailors/${c.id}`);
}
</script>

<template>
  <DetailPageSkeleton v-if="loading" />

  <template v-else-if="catalog">
    <!-- Hero header -->
    <section
      class="relative px-5 pb-5 overflow-hidden bg-cui-panel"
      style="padding-top: max(0.875rem, env(safe-area-inset-top))"
    >
      <img
        :src="landscapeImage(`cover-${catalog.id}`)"
        :alt="catalog.name"
        class="absolute inset-0 w-full h-full object-cover"
      />
      <div
        class="absolute inset-0 mix-blend-multiply opacity-60"
        :style="{
          background: catalog.previewSwatches[0] || 'linear-gradient(160deg,#0f172a,#3730a3)',
        }"
      />
      <div class="absolute inset-0 bg-cui-ink/40" />
      <div class="relative z-10 flex items-center justify-between mb-5">
        <BackButton :fallback="tailor ? `/tailors/${tailor.id}` : '/client'" tone="chip" />
        <AppBadge :tone="isPremium ? 'gold' : 'teal'" filled>
          {{ catalog.visibility.toUpperCase() }}
        </AppBadge>
      </div>
      <h1 class="relative z-10 font-display text-2xl text-white font-bold leading-tight">
        {{ catalog.name }}
      </h1>
      <p class="relative z-10 text-sm text-white/70 mt-1.5">
        {{ catalog.designCount }} designs · <FashionIdChip :id="catalog.fashionId" tone="dark" />
      </p>
    </section>

    <!-- Tailor row -->
    <button
      v-if="tailor"
      type="button"
      class="w-full px-5 py-3.5 flex items-center gap-3 border-b border-cui-line hover:bg-cui-panel transition-colors"
      @click="viewTailor"
    >
      <AppAvatar :src="tailor.avatarUrl" :name="tailor.name" size="sm" tone="navy" />
      <div class="flex-1 text-left min-w-0">
        <div class="text-sm font-bold text-cui-ink truncate">{{ tailor.name }}</div>
        <div class="text-xs text-cui-mute">
          ★ {{ tailor.rating.toFixed(1) }} ({{ tailor.reviewCount }})
        </div>
      </div>
      <span class="text-lg text-cui-mute">›</span>
    </button>

    <!-- Premium gate notice -->
    <div
      v-if="isPremium"
      class="mx-5 mt-4 mb-2 bg-cui-accent/5 border border-cui-accent/30 rounded-card p-4"
    >
      <div class="flex items-start gap-3">
        <div class="w-10 h-10 rounded-[14px] bg-cui-accent grid place-items-center flex-shrink-0">
          <svg viewBox="0 0 24 24" class="w-5 h-5 stroke-white fill-none" stroke-width="2">
            <rect x="3" y="11" width="18" height="11" rx="2" />
            <path d="M7 11V7a5 5 0 0110 0v4" />
          </svg>
        </div>
        <div class="flex-1">
          <div class="text-sm font-bold text-cui-ink">Premium catalog</div>
          <div class="text-xs text-cui-body mt-0.5 leading-relaxed">
            Designs in this catalog are gated behind <strong>Premium</strong>. Subscribe to unlock
            full design previews and pricing.
          </div>
          <RouterLink
            to="/settings/subscription"
            class="mt-2.5 inline-block text-xs font-bold text-cui-accent underline"
          >
            See Premium →
          </RouterLink>
        </div>
      </div>
    </div>

    <!-- Designs grid -->
    <section class="px-5 pt-3 pb-8 bg-white">
      <div v-if="!designs.length" class="text-center text-cui-mute text-sm py-10">
        No designs in this catalog yet.
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div v-for="d in designs" :key="d.id" class="design-cell" @click="openDesign(d.id)">
          <DesignCard :design="d" class="!w-full !h-[260px]" />
        </div>
      </div>
    </section>
  </template>

  <NotFoundState
    v-else
    icon="collection"
    title="Catalog not found"
    body="This catalog may have been removed by its tailor."
  />
</template>

<style scoped>
.design-cell {
  cursor: pointer;
}
</style>
