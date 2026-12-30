<script setup lang="ts">
defineOptions({ name: 'TailorListingsPage' });
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useRequest } from '@/services/alova';
import { usePageRefresh } from '@/composables/usePageRefresh';
import TIcon from '@/components/tailor/icons/TIcon.vue';
import TailorHeroTicks from '@/components/tailor/TailorHeroTicks.vue';
import TailorPushedBack from '@/components/tailor/TailorPushedBack.vue';
import TailorSheet from '@/components/tailor/TailorSheet.vue';
import TailorCatalogCard from '@/components/tailor/TailorCatalogCard.vue';
import TailorDesignTile from '@/components/tailor/TailorDesignTile.vue';
import { catalogsApi } from '@/services/api/catalogs';
import { designsApi } from '@/services/api/designs';
import { useAuthStore } from '@/stores/auth';
import { useListingLifecycle } from '@/composables/useListingLifecycle';
import { useTailorListingsLocal, type ListingKind } from '@/stores/tailor-listings-local';
import { isDemoEmail, DEMO_TAILOR_CATALOGS, DEMO_TAILOR_DESIGNS } from '@/utils/demo-account';
import type { Catalog, Design } from '@/types/domain';

const router = useRouter();
const auth = useAuthStore();
const local = useTailorListingsLocal();
const tab = ref<'catalogs' | 'designs'>('catalogs');
const showCreate = ref(false);

// The logged-in tailor's own listings, fetched server-side. The backend's
// `providerId` filter on /designs and /catalogs maps to the owning USER id, so
// filter by the auth user's id (NOT the profile id from `auth.user`).
const providerId = computed(() => auth.authUser?.id ?? '');

const {
  data: designsRes,
  loading: loadingDesigns,
  send: reloadDesigns,
} = useRequest(() => designsApi.list({ providerId: providerId.value, perPage: 50 }), {
  immediate: !!auth.authUser,
});
const {
  data: catalogsRes,
  loading: loadingCatalogs,
  send: reloadCatalogs,
} = useRequest(() => catalogsApi.list({ providerId: providerId.value, perPage: 50 }), {
  immediate: !!auth.authUser,
});

// DEMO-ONLY: seed the shop window for the screenshot account (see
// utils/demo-account). Loading is forced false so skeletons never cover
// the seeded lists.
const isDemo = computed(() => isDemoEmail(auth.authUser?.email));

const allDesigns = computed(() =>
  isDemo.value ? DEMO_TAILOR_DESIGNS : (designsRes.value?.data ?? []),
);
const allCatalogs = computed(() =>
  isDemo.value ? DEMO_TAILOR_CATALOGS : (catalogsRes.value?.data ?? []),
);
const loading = computed(
  () =>
    !isDemo.value &&
    ((loadingDesigns.value && !designsRes.value) || (loadingCatalogs.value && !catalogsRes.value)),
);

// Archive/delete are frontend-local (no backend endpoints yet, see
// stores/tailor-listings-local). Live lists drive every count; archived
// items keep a dimmed group at the bottom of their tab so nothing is
// trapped out of reach.
const myCatalogs = computed(() =>
  allCatalogs.value.filter(
    (c) => !local.isDeleted('catalog', c.id) && !local.isArchived('catalog', c.id),
  ),
);
const archivedCatalogs = computed(() =>
  allCatalogs.value.filter(
    (c) => !local.isDeleted('catalog', c.id) && local.isArchived('catalog', c.id),
  ),
);
const myDesigns = computed(() =>
  allDesigns.value.filter(
    (d) => !local.isDeleted('design', d.id) && !local.isArchived('design', d.id),
  ),
);
const archivedDesigns = computed(() =>
  allDesigns.value.filter(
    (d) => !local.isDeleted('design', d.id) && local.isArchived('design', d.id),
  ),
);

function goCreate(kind: 'catalog' | 'design') {
  showCreate.value = false;
  void router.push(
    kind === 'catalog' ? '/tailor/listings/catalogs/new' : '/tailor/listings/designs/new',
  );
}

// Tap-through is the read path; management actions live in each card's ⋯ menu.
function openCatalog(c: Catalog) {
  void router.push(`/tailor/listings/catalogs/${c.id}`);
}
function openDesign(d: Design) {
  void router.push(`/tailor/listings/designs/${d.id}`);
}

// Designs carry a server-set `promoted` flag while a promotion window is live.
function isPromoted(d: Design): boolean {
  return Boolean(d.promoted);
}
function editItem(kind: ListingKind, id: string) {
  void router.push(
    kind === 'catalog'
      ? `/tailor/listings/catalogs/${id}/edit`
      : `/tailor/listings/designs/${id}/edit`,
  );
}
const lifecycle = useListingLifecycle();

function archiveItem(kind: ListingKind, id: string) {
  void lifecycle.archive(kind, id);
}
function unarchiveItem(kind: ListingKind, id: string) {
  void lifecycle.unarchive(kind, id);
}

const pendingDelete = ref<{ kind: ListingKind; id: string; name: string } | null>(null);
async function confirmDelete() {
  const p = pendingDelete.value;
  if (!p) return;
  await lifecycle.remove(p.kind, p.id);
  pendingDelete.value = null;
}

const TABS = [
  { key: 'catalogs' as const, label: 'Catalogs' },
  { key: 'designs' as const, label: 'Designs' },
];

usePageRefresh(() => Promise.all([reloadDesigns(), reloadCatalogs()]));
</script>

<template>
  <!-- ═══ Studio header, the shop window ═══ -->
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
      <div class="grid grid-cols-3 gap-2">
        <div class="tui-skeleton row-span-3 rounded-xl" />
        <div class="col-span-2 flex flex-col justify-center gap-2">
          <div class="tui-skeleton h-3 w-2/3" />
          <div class="tui-skeleton h-3 w-1/3" />
        </div>
        <div v-for="p in 4" :key="p" class="tui-skeleton aspect-square rounded-lg" />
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
    <div
      v-if="!myCatalogs.length && !archivedCatalogs.length"
      class="flex flex-col items-center text-center py-12"
    >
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
    <template v-else>
      <div class="space-y-3">
        <TailorCatalogCard
          v-for="c in myCatalogs"
          :key="c.id"
          :catalog="c"
          @click="openCatalog(c)"
          @edit="editItem('catalog', c.id)"
          @archive="archiveItem('catalog', c.id)"
          @delete="pendingDelete = { kind: 'catalog', id: c.id, name: c.name }"
        />
      </div>
      <template v-if="archivedCatalogs.length">
        <p class="tui-eyebrow pt-6 pb-3">Archived</p>
        <div class="space-y-3">
          <TailorCatalogCard
            v-for="c in archivedCatalogs"
            :key="c.id"
            :catalog="c"
            archived
            class="opacity-60"
            @click="openCatalog(c)"
            @edit="editItem('catalog', c.id)"
            @unarchive="unarchiveItem('catalog', c.id)"
            @delete="pendingDelete = { kind: 'catalog', id: c.id, name: c.name }"
          />
        </div>
      </template>
    </template>
  </section>

  <!-- ═══ Designs ═══ -->
  <section v-else class="px-5 pt-4 pb-8">
    <div
      v-if="!myDesigns.length && !archivedDesigns.length"
      class="flex flex-col items-center text-center py-12"
    >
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
    <template v-else>
      <!-- Tiles are action-free: design management (edit/archive/delete)
           lives on the design detail page's ⋯ menu. -->
      <div class="grid grid-cols-2 gap-4">
        <div v-for="d in myDesigns" :key="d.id" class="relative">
          <TailorDesignTile :design="d" @click="openDesign(d)" />
          <span
            v-if="isPromoted(d)"
            class="tui-chip tui-chip-ok absolute top-2 left-2 pointer-events-none"
          >
            Promoted
          </span>
        </div>
      </div>
      <template v-if="archivedDesigns.length">
        <p class="tui-eyebrow pt-6 pb-3">Archived</p>
        <div class="grid grid-cols-2 gap-4">
          <TailorDesignTile
            v-for="d in archivedDesigns"
            :key="d.id"
            :design="d"
            class="opacity-60"
            @click="openDesign(d)"
          />
        </div>
      </template>
    </template>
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

  <!-- ═══ Delete confirm ═══ -->
  <TailorSheet
    :model-value="!!pendingDelete"
    :title="`Delete ${pendingDelete?.name ?? ''}?`"
    sub="This permanently removes it from your shop window."
    @update:model-value="pendingDelete = null"
  >
    <div class="flex gap-3">
      <button
        type="button"
        class="tui-btn tui-btn-secondary tui-btn-lg flex-1"
        @click="pendingDelete = null"
      >
        Cancel
      </button>
      <button type="button" class="tui-btn tui-btn-danger tui-btn-lg flex-1" @click="confirmDelete">
        Delete
      </button>
    </div>
  </TailorSheet>
</template>
