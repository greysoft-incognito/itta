<script setup lang="ts">
defineOptions({ name: 'TailorListingsPage' });
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useRequest } from '@/services/alova';
import TopBar from '@/components/layout/TopBar.vue';
import AppBadge from '@/components/ui/AppBadge.vue';
import AppButton from '@/components/ui/AppButton.vue';
import AppEmptyState from '@/components/ui/AppEmptyState.vue';
import AppTabs from '@/components/ui/AppTabs.vue';
import AppBottomSheet from '@/components/ui/AppBottomSheet.vue';
import AppSkeleton from '@/components/ui/AppSkeleton.vue';
import CatalogCard from '@/components/domain/CatalogCard.vue';
import { catalogsApi } from '@/services/api/catalogs';
import { designsApi } from '@/services/api/designs';
import { useAuthStore } from '@/stores/auth';
import { formatNaira } from '@/utils/format';
import { designImageFor } from '@/utils/images';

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
  <TopBar title="My listings" :show-back="false">
    <template #action>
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
    </template>
  </TopBar>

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

  <AppTabs
    v-model="tab"
    :tabs="[
      { key: 'catalogs', label: 'Catalogs', badge: myCatalogs.length },
      { key: 'designs', label: 'Designs', badge: myDesigns.length },
    ]"
  />

  <section v-if="loading" class="px-5 py-4 bg-white grid grid-cols-2 gap-3">
    <article v-for="i in 4" :key="`sk-${i}`">
      <AppSkeleton w="w-full" h="aspect-[3/4]" rounded="md" />
      <AppSkeleton w="w-3/4" h="h-3" class="mt-2" />
      <AppSkeleton w="w-1/2" h="h-2.5" class="mt-1" />
    </article>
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
    <div v-else class="grid grid-cols-2 gap-3">
      <article
        v-for="d in myDesigns"
        :key="d.id"
        class="bg-white rounded-card overflow-hidden cursor-pointer transition-transform active:scale-[0.99]"
        @click="router.push(`/tailor/listings/designs/${d.id}/edit`)"
      >
        <div class="h-[160px] relative overflow-hidden bg-warm">
          <img
            :src="designImageFor(d)"
            :alt="d.title"
            loading="lazy"
            class="absolute inset-0 w-full h-full object-cover"
          />
          <div
            class="absolute inset-0 mix-blend-multiply opacity-55"
            :style="{ background: d.swatch }"
          />
          <AppBadge
            v-if="d.isPremium"
            tone="gold"
            filled
            class="absolute top-2 left-2 !text-[8px] z-10"
          >
            PREMIUM
          </AppBadge>
        </div>
        <div class="px-3 py-2.5">
          <div class="text-xs font-bold text-ink-1 truncate">{{ d.title }}</div>
          <div class="text-[10px] text-ink-3 mt-0.5">{{ d.fashionId }}</div>
          <div class="text-sm font-bold text-navy-1 mt-1.5">
            {{ d.isPremium ? 'Itta Plus' : formatNaira(d.price) }}
          </div>
        </div>
      </article>
    </div>
  </section>
</template>
