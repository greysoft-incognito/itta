<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useRequest } from '@/services/alova';
import BackButton from '@/components/layout/BackButton.vue';
import DesignCard from '@/components/domain/DesignCard.vue';
import CreatorCard from '@/components/domain/CreatorCard.vue';
import AppTabs from '@/components/ui/AppTabs.vue';
import AppEmptyState from '@/components/ui/AppEmptyState.vue';
import DesignCardSkeleton from '@/components/skeletons/DesignCardSkeleton.vue';
import CreatorCardSkeleton from '@/components/skeletons/CreatorCardSkeleton.vue';
import FabricCardSkeleton from '@/components/skeletons/FabricCardSkeleton.vue';
import { useWishlistStore } from '@/stores/wishlist';
import { designsApi } from '@/services/api/designs';
import { fabricsApi } from '@/services/api/fabrics';
import { creatorsApi } from '@/services/api/creators';
import { formatNaira } from '@/utils/format';
import { squareImage } from '@/utils/images';
import type { Design, Fabric, Creator } from '@/types/domain';

const router = useRouter();
const wishlist = useWishlistStore();

const tab = ref<'designs' | 'fabrics' | 'creators'>('designs');

// Saved designs/fabrics come from the auth user's server-side saved lists. These
// are bounded views (a wishlist isn't an infinite feed), so Pattern S: a bounded
// `useRequest` with a generous `perPage`, then unwrap the paginated envelope via a
// computed. Creators have no `/me/saved` endpoint, so they stay client-filtered
// against the local wishlist store off `creatorsApi.list()`.
const { data: savedDesignsRes, loading: loadingDesigns } = useRequest(
  () => designsApi.saved({ perPage: 50 }),
  { immediate: true },
);
const { data: savedFabricsRes, loading: loadingFabrics } = useRequest(
  () => fabricsApi.saved({ perPage: 50 }),
  { immediate: true },
);
const { data: allCreatorsRes, loading: loadingCreators } = useRequest(
  () => creatorsApi.list({ perPage: 50 }),
  { immediate: true },
);

const loading = computed(
  () => loadingDesigns.value || loadingFabrics.value || loadingCreators.value,
);

const savedDesigns = computed<Design[]>(() => savedDesignsRes.value?.data ?? []);
const savedFabrics = computed<Fabric[]>(() => savedFabricsRes.value?.data ?? []);
const savedCreators = computed<Creator[]>(() =>
  (allCreatorsRes.value?.data ?? []).filter((f) => wishlist.creators.includes(f.id)),
);

const counts = computed(() => ({
  designs: savedDesigns.value.length,
  fabrics: savedFabrics.value.length,
  creators: savedCreators.value.length,
}));

function openDesign(id: string) {
  void router.push(`/designs/${id}`);
}
function openFabric(listingId?: string) {
  // A fabric is browsed via its marketplace listing, not its own id.
  if (listingId) void router.push(`/marketplace/${listingId}`);
}
function openCreator(id: string) {
  void router.push(`/creators/${id}`);
}

const tabs = [
  { key: 'designs' as const, label: 'Designs' },
  { key: 'fabrics' as const, label: 'Fabrics' },
  { key: 'creators' as const, label: 'Creators' },
];
</script>

<template>
  <section
    class="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-line px-5 pt-3.5 pb-3 flex items-center justify-between"
  >
    <BackButton fallback="/client/profile" />
    <h1 class="text-base font-bold text-ink-1">Wishlist</h1>
    <span class="w-9 h-9" />
  </section>

  <AppTabs
    :model-value="tab"
    :tabs="tabs.map((t) => ({ ...t, badge: counts[t.key] }))"
    @update:model-value="(v) => (tab = v)"
  />

  <section v-if="loading" class="px-5 py-4 bg-white">
    <div v-if="tab === 'designs'" class="grid grid-cols-2 gap-3">
      <DesignCardSkeleton v-for="i in 4" :key="i" />
    </div>
    <div v-else-if="tab === 'fabrics'" class="grid grid-cols-2 gap-2.5">
      <FabricCardSkeleton v-for="i in 4" :key="i" />
    </div>
    <div v-else class="grid grid-cols-2 gap-3">
      <CreatorCardSkeleton v-for="i in 4" :key="i" />
    </div>
  </section>

  <!-- Designs -->
  <section v-else-if="tab === 'designs'" class="px-5 py-4 bg-white">
    <AppEmptyState
      v-if="!savedDesigns.length"
      icon="wishlist"
      title="No designs saved yet"
      body="Tap the heart on any design to save it here for inspiration or to share with a creator later."
    />
    <div v-else class="grid grid-cols-2 gap-3 stagger">
      <div v-for="d in savedDesigns" :key="d.id" class="cursor-pointer" @click="openDesign(d.id)">
        <DesignCard
          :design="d"
          class="!w-full !h-[260px]"
          @toggle-bookmark="wishlist.toggleDesign"
        />
      </div>
    </div>
  </section>

  <!-- Fabrics -->
  <section v-else-if="tab === 'fabrics'" class="px-5 py-4 bg-white">
    <AppEmptyState
      v-if="!savedFabrics.length"
      icon="fabric"
      title="No fabrics saved yet"
      body="Browse the marketplace and bookmark fabrics you might want to send to your creator."
    />
    <div v-else class="grid grid-cols-2 gap-2.5 stagger">
      <article
        v-for="f in savedFabrics"
        :key="f.id"
        class="bg-white border border-line rounded-[18px] overflow-hidden cursor-pointer hover:border-gold transition-colors"
        @click="openFabric(f.listingId)"
      >
        <div class="h-[110px] relative overflow-hidden bg-warm">
          <img
            :src="squareImage(`fabric-${f.id}`)"
            :alt="f.name"
            loading="lazy"
            class="absolute inset-0 w-full h-full object-cover"
          />
          <div
            class="absolute inset-0 mix-blend-multiply opacity-60"
            :style="{ background: f.swatch }"
          />
        </div>
        <div class="px-3 py-2.5">
          <div class="text-xs font-bold text-ink-1 truncate">{{ f.name }}</div>
          <div class="text-[11px] font-extrabold text-navy-1 mt-0.5">
            {{ formatNaira(f.pricePerUnit) }}
          </div>
        </div>
      </article>
    </div>
  </section>

  <!-- Creators -->
  <section v-else class="px-5 py-4 bg-white">
    <AppEmptyState
      v-if="!savedCreators.length"
      icon="wishlist"
      title="No creators followed"
      body="Follow creators whose work you love, you'll see updates from them and they'll surface first when you search."
    />
    <div v-else class="grid grid-cols-2 gap-3 stagger">
      <CreatorCard
        v-for="f in savedCreators"
        :key="f.id"
        :creator="f"
        class="!w-full"
        @click="openCreator(f.id)"
      />
    </div>
  </section>
</template>
