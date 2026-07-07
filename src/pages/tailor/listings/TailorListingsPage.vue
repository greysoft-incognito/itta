<script setup lang="ts">
defineOptions({ name: 'TailorListingsPage' });
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useRequest } from '@/services/alova';
import TIcon from '@/components/tailor/icons/TIcon.vue';
import TailorHeroTicks from '@/components/tailor/TailorHeroTicks.vue';
import TailorPushedBack from '@/components/tailor/TailorPushedBack.vue';
import TailorSheet from '@/components/tailor/TailorSheet.vue';
import TailorCatalogCard from '@/components/tailor/TailorCatalogCard.vue';
import TailorDesignTile from '@/components/tailor/TailorDesignTile.vue';
import { catalogsApi } from '@/services/api/catalogs';
import { designsApi } from '@/services/api/designs';
import { useAuthStore } from '@/stores/auth';
import { isDemoEmail, DEMO_TAILOR_CATALOGS, DEMO_TAILOR_DESIGNS } from '@/utils/demo-account';

const router = useRouter();
const auth = useAuthStore();
const tab = ref<'catalogs' | 'designs'>('catalogs');
const showCreate = ref(false);

// The logged-in tailor's own listings, fetched server-side. The backend's
// `providerId` filter on /designs and /catalogs maps to the owning USER id, so
// filter by the auth user's id (NOT the profile id from `auth.user`).
const providerId = computed(() => auth.authUser?.id ?? '');

const { data: designsRes, loading: loadingDesigns } = useRequest(
  () => designsApi.list({ providerId: providerId.value, perPage: 50 }),
  { immediate: !!auth.authUser },
);
const { data: catalogsRes, loading: loadingCatalogs } = useRequest(
  () => catalogsApi.list({ providerId: providerId.value, perPage: 50 }),
  { immediate: !!auth.authUser },
);

// DEMO-ONLY: seed the shop window for the screenshot account (see
// utils/demo-account). Loading is forced false so skeletons never cover
// the seeded lists.
const isDemo = computed(() => isDemoEmail(auth.authUser?.email));

const myDesigns = computed(() =>
  isDemo.value ? DEMO_TAILOR_DESIGNS : (designsRes.value?.data ?? []),
);
const myCatalogs = computed(() =>
  isDemo.value ? DEMO_TAILOR_CATALOGS : (catalogsRes.value?.data ?? []),
);
const loading = computed(() => !isDemo.value && (loadingDesigns.value || loadingCatalogs.value));

function goCreate(kind: 'catalog' | 'design') {
  showCreate.value = false;
  void router.push(
    kind === 'catalog' ? '/tailor/listings/catalogs/new' : '/tailor/listings/designs/new',
  );
}

const TABS = [
  { key: 'catalogs' as const, label: 'Catalogs' },
  { key: 'designs' as const, label: 'Designs' },
];
</script>

<template>
  <!-- ═══ Studio header — the shop window ═══ -->
  <section class="relative overflow-hidden bg-white">
    <div
      class="absolute -top-20 -right-20 w-56 h-56 rounded-full pointer-events-none"
      style="background: radial-gradient(circle, rgba(79, 70, 229, 0.06), transparent 70%)"
      aria-hidden="true"
    />
    <TailorHeroTicks />
    <div class="relative z-10 px-5 pb-4" style="padding-top: max(12px, env(safe-area-inset-top))">
      <div class="flex items-center justify-between gap-3">
        <div class="flex items-center gap-1 min-w-0">
          <TailorPushedBack />
          <h1 class="tui-display">My listings</h1>
        </div>
        <button
          type="button"
          class="tui-btn tui-btn-primary tui-btn-md shrink-0"
          @click="showCreate = true"
        >
          <TIcon name="plus" :size="16" />
          New
        </button>
      </div>
      <div v-if="loading" class="tui-skeleton h-4 w-44 mt-2" />
      <p v-else class="tui-body mt-2">
        <template v-if="myCatalogs.length || myDesigns.length">
          <span class="font-semibold text-tui-ink tabular-nums">{{ myCatalogs.length }}</span>
          catalog{{ myCatalogs.length === 1 ? '' : 's' }} ·
          <span class="font-semibold text-tui-ink tabular-nums">{{ myDesigns.length }}</span>
          design{{ myDesigns.length === 1 ? '' : 's' }} live
        </template>
        <template v-else>What clients see when they find your studio.</template>
      </p>
    </div>
  </section>

  <!-- ═══ Sticky kind switch ═══ -->
  <div class="tui-toolbar px-5 pb-3">
    <nav class="tui-seg" aria-label="Listing kind">
      <button
        v-for="t in TABS"
        :key="t.key"
        type="button"
        :class="['tui-seg-btn', tab === t.key && 'on']"
        @click="tab = t.key"
      >
        {{ t.label }}
        <span class="tabular-nums opacity-60">{{
          t.key === 'catalogs' ? myCatalogs.length : myDesigns.length
        }}</span>
      </button>
    </nav>
  </div>

  <!-- ═══ Skeletons match the active tab's real geometry ═══ -->
  <section v-if="loading && tab === 'catalogs'" class="px-5 pt-4 pb-8 space-y-3">
    <div v-for="i in 3" :key="`skc-${i}`" class="tui-card">
      <div class="flex items-center gap-3">
        <div class="tui-skeleton w-14 h-14 rounded-xl" />
        <div class="flex-1 space-y-2">
          <div class="tui-skeleton h-3 w-1/2" />
          <div class="tui-skeleton h-3 w-1/3" />
        </div>
        <div class="tui-skeleton h-5 w-16 rounded-full" />
      </div>
      <div class="flex gap-2 mt-3">
        <div v-for="p in 3" :key="p" class="tui-skeleton flex-1 h-16 rounded-lg" />
      </div>
    </div>
  </section>
  <section v-else-if="loading" class="px-5 pt-4 pb-8 grid grid-cols-2 gap-4">
    <div v-for="i in 4" :key="`skd-${i}`">
      <div class="tui-skeleton aspect-[4/5] rounded-2xl" />
      <div class="tui-skeleton h-3 w-2/3 mt-2" />
      <div class="tui-skeleton h-3 w-1/3 mt-2" />
    </div>
  </section>

  <!-- ═══ Catalogs ═══ -->
  <section v-else-if="tab === 'catalogs'" class="px-5 pt-4 pb-8">
    <div v-if="!myCatalogs.length" class="flex flex-col items-center text-center py-12">
      <div class="w-16 h-16 rounded-[20px] bg-tui-panel grid place-items-center text-tui-mute">
        <TIcon name="grid" :size="28" />
      </div>
      <h2 class="tui-h2 mt-4">No catalogs yet</h2>
      <p class="tui-body mt-1 max-w-[260px]">Create one to bundle related designs.</p>
      <button
        type="button"
        class="tui-btn tui-btn-primary tui-btn-md mt-4"
        @click="goCreate('catalog')"
      >
        Create a catalog
      </button>
    </div>
    <div v-else class="space-y-3">
      <TailorCatalogCard
        v-for="c in myCatalogs"
        :key="c.id"
        :catalog="c"
        @click="router.push(`/tailor/listings/catalogs/${c.id}/edit`)"
      />
    </div>
  </section>

  <!-- ═══ Designs ═══ -->
  <section v-else class="px-5 pt-4 pb-8">
    <div v-if="!myDesigns.length" class="flex flex-col items-center text-center py-12">
      <div class="w-16 h-16 rounded-[20px] bg-tui-panel grid place-items-center text-tui-mute">
        <TIcon name="hanger" :size="28" />
      </div>
      <h2 class="tui-h2 mt-4">No designs yet</h2>
      <p class="tui-body mt-1 max-w-[260px]">
        Publish a design so clients can find and request your work.
      </p>
      <button
        type="button"
        class="tui-btn tui-btn-primary tui-btn-md mt-4"
        @click="goCreate('design')"
      >
        Add a design
      </button>
    </div>
    <div v-else class="grid grid-cols-2 gap-4">
      <TailorDesignTile
        v-for="d in myDesigns"
        :key="d.id"
        :design="d"
        @click="router.push(`/tailor/listings/designs/${d.id}/edit`)"
      />
    </div>
  </section>

  <!-- ═══ Create sheet ═══ -->
  <TailorSheet v-model="showCreate" title="Add to your listings" sub="What do you want to create?">
    <div class="space-y-3">
      <button
        type="button"
        class="tui-card w-full flex items-center gap-3 text-left hover:bg-tui-panel transition-colors"
        @click="goCreate('catalog')"
      >
        <span
          class="w-10 h-10 rounded-xl bg-tui-accent/5 grid place-items-center text-tui-accent shrink-0"
        >
          <TIcon name="grid" :size="20" />
        </span>
        <span class="min-w-0 flex-1">
          <span class="block text-sm leading-5 font-semibold text-tui-ink">New catalog</span>
          <span class="tui-cap block">A collection to group designs</span>
        </span>
        <TIcon name="chevron-right" :size="16" class="text-tui-mute shrink-0" />
      </button>
      <button
        type="button"
        class="tui-card w-full flex items-center gap-3 text-left hover:bg-tui-panel transition-colors"
        @click="goCreate('design')"
      >
        <span
          class="w-10 h-10 rounded-xl bg-tui-accent/5 grid place-items-center text-tui-accent shrink-0"
        >
          <TIcon name="hanger" :size="20" />
        </span>
        <span class="min-w-0 flex-1">
          <span class="block text-sm leading-5 font-semibold text-tui-ink">New design</span>
          <span class="tui-cap block">Add a piece to one of your catalogs</span>
        </span>
        <TIcon name="chevron-right" :size="16" class="text-tui-mute shrink-0" />
      </button>
    </div>
  </TailorSheet>
</template>
