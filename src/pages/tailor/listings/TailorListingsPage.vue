<script setup lang="ts">
defineOptions({ name: 'TailorListingsPage' });
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useRequest } from '@/services/alova';
import AppButton from '@/components/ui/AppButton.vue';
import AppEmptyState from '@/components/ui/AppEmptyState.vue';
import AppBottomSheet from '@/components/ui/AppBottomSheet.vue';
import AppSkeleton from '@/components/ui/AppSkeleton.vue';
import CatalogCard from '@/components/domain/CatalogCard.vue';
import DesignCard from '@/components/domain/DesignCard.vue';
import DesignCardSkeleton from '@/components/skeletons/DesignCardSkeleton.vue';
import { catalogsApi } from '@/services/api/catalogs';
import { designsApi } from '@/services/api/designs';
import { useAuthStore } from '@/stores/auth';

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

const myDesigns = computed(() => designsRes.value?.data ?? []);
const myCatalogs = computed(() => catalogsRes.value?.data ?? []);
const loading = computed(() => loadingDesigns.value || loadingCatalogs.value);

function goCreate(kind: 'catalog' | 'design') {
  showCreate.value = false;
  void router.push(
    kind === 'catalog' ? '/tailor/listings/catalogs/new' : '/tailor/listings/designs/new',
  );
}
</script>

<template>
  <!-- Header + tab strip on one sticky white surface — same root-tab
       anatomy as Home/Requests/Jobs/Profile. The navy "+" chip keeps the
       create affordance in the header. -->
  <div class="sticky top-0 z-30 bg-white border-b border-line/40">
    <header
      class="px-5 pb-2 flex items-center justify-between"
      style="padding-top: max(0.875rem, env(safe-area-inset-top))"
    >
      <h1 class="text-lg font-bold text-ink-1">My listings</h1>
      <button
        type="button"
        class="itta-top-bar-btn bg-navy-1 text-white"
        aria-label="New listing"
        @click="showCreate = true"
      >
        <svg
          viewBox="0 0 24 24"
          class="w-4 h-4 stroke-white fill-none"
          stroke-width="2.5"
          stroke-linecap="round"
        >
          <line x1="12" y1="5" x2="12" y2="19" />
          <line x1="5" y1="12" x2="19" y2="12" />
        </svg>
      </button>
    </header>

    <nav aria-label="Listing kind" class="flex gap-5 px-5 pt-1 pb-2 overflow-x-auto no-scrollbar">
      <button
        v-for="t in [
          { key: 'catalogs' as const, label: 'Catalogs', count: myCatalogs.length },
          { key: 'designs' as const, label: 'Designs', count: myDesigns.length },
        ]"
        :key="t.key"
        type="button"
        :class="[
          'shrink-0 whitespace-nowrap text-sm font-semibold transition-colors',
          tab === t.key ? 'text-ink-1' : 'text-ink-3 hover:text-ink-2',
        ]"
        @click="tab = t.key"
      >
        {{ t.label }}
        <span v-if="t.count" class="text-[10px] ml-1 opacity-70">{{ t.count }}</span>
      </button>
    </nav>
  </div>

  <AppBottomSheet
    v-model="showCreate"
    title="Add to your listings"
    sub="What do you want to create?"
  >
    <div class="grid gap-2.5">
      <button
        type="button"
        class="flex items-center gap-3 bg-white border border-line/50 rounded-card p-4 text-left hover:bg-warm/40 transition-colors"
        @click="goCreate('catalog')"
      >
        <div class="w-10 h-10 rounded-[14px] bg-teal-light grid place-items-center flex-shrink-0">
          <svg
            viewBox="0 0 24 24"
            class="w-5 h-5 stroke-teal fill-none"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path d="M3 3h7v7H3z" />
            <path d="M14 3h7v7h-7z" />
            <path d="M14 14h7v7h-7z" />
            <path d="M3 14h7v7H3z" />
          </svg>
        </div>
        <div>
          <div class="text-sm font-bold text-ink-1">New catalog</div>
          <div class="text-[12px] text-ink-3">A collection to group designs</div>
        </div>
      </button>
      <button
        type="button"
        class="flex items-center gap-3 bg-white border border-line/50 rounded-card p-4 text-left hover:bg-warm/40 transition-colors"
        @click="goCreate('design')"
      >
        <div class="w-10 h-10 rounded-[14px] bg-gold-light grid place-items-center flex-shrink-0">
          <svg
            viewBox="0 0 24 24"
            class="w-5 h-5 stroke-gold-dark fill-none"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z" />
            <circle cx="12" cy="13" r="4" />
          </svg>
        </div>
        <div>
          <div class="text-sm font-bold text-ink-1">New design</div>
          <div class="text-[12px] text-ink-3">Add a piece to one of your catalogs</div>
        </div>
      </button>
    </div>
  </AppBottomSheet>

  <!-- Skeletons match the real geometry of the active tab: edge-to-edge
       CatalogCard rows vs the 2-col design-card grid. -->
  <section v-if="loading && tab === 'catalogs'" class="py-2 bg-white">
    <article v-for="i in 3" :key="`skc-${i}`" class="px-5 py-3.5 border-b border-line/50">
      <div class="flex items-center gap-3">
        <AppSkeleton w="w-14" h="h-14" rounded="lg" />
        <div class="flex-1">
          <AppSkeleton w="w-1/2" h="h-3.5" />
          <AppSkeleton w="w-1/3" h="h-2.5" class="mt-1.5" />
        </div>
        <AppSkeleton w="w-14" h="h-4" rounded="md" />
      </div>
    </article>
  </section>
  <section v-else-if="loading" class="px-5 py-4 bg-white grid grid-cols-2 gap-3">
    <DesignCardSkeleton v-for="i in 4" :key="`skd-${i}`" class="!w-full !h-auto aspect-[4/5]" />
  </section>

  <!-- Catalogs -->
  <section v-else-if="tab === 'catalogs'" class="py-2 bg-white">
    <AppEmptyState
      v-if="!myCatalogs.length"
      icon="generic"
      title="No catalogs yet"
      body="Create one to bundle related designs."
      pad="sm"
    >
      <AppButton variant="primary" :block="false" @click="showCreate = true">
        Create a catalog
      </AppButton>
    </AppEmptyState>
    <CatalogCard
      v-for="c in myCatalogs"
      :key="c.id"
      :catalog="c"
      class="cursor-pointer"
      @click="router.push(`/tailor/listings/catalogs/${c.id}/edit`)"
    />
  </section>

  <!-- Designs -->
  <section v-else class="px-5 py-4 bg-white">
    <AppEmptyState
      v-if="!myDesigns.length"
      icon="generic"
      title="No designs yet"
      body="Publish a design so Clients can find and request your work."
      pad="sm"
    >
      <AppButton variant="primary" :block="false" @click="showCreate = true">
        Add a design
      </AppButton>
    </AppEmptyState>
    <!-- Same DesignCard the client grids use (search, profile recommended),
         so a tailor's listings look exactly like what clients browse. -->
    <div v-else class="grid grid-cols-2 gap-3">
      <div
        v-for="d in myDesigns"
        :key="d.id"
        class="cursor-pointer"
        @click="router.push(`/tailor/listings/designs/${d.id}/edit`)"
      >
        <DesignCard :design="d" :show-heart="false" class="!w-full !h-auto aspect-[4/5]" />
      </div>
    </div>
  </section>
</template>
