<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import BackButton from '@/components/layout/BackButton.vue';
import DesignCard from '@/components/domain/DesignCard.vue';
import FashionerCard from '@/components/domain/FashionerCard.vue';
import AppTabs from '@/components/ui/AppTabs.vue';
import AppEmptyState from '@/components/ui/AppEmptyState.vue';
import DesignCardSkeleton from '@/components/skeletons/DesignCardSkeleton.vue';
import FashionerCardSkeleton from '@/components/skeletons/FashionerCardSkeleton.vue';
import FabricCardSkeleton from '@/components/skeletons/FabricCardSkeleton.vue';
import { useWishlistStore } from '@/stores/wishlist';
import { designsApi } from '@/services/api/designs';
import { fabricsApi } from '@/services/api/fabrics';
import { fashionersApi } from '@/services/api/fashioners';
import { formatNaira } from '@/utils/format';
import { squareImage } from '@/utils/images';
import type { Design, Fabric, Fashioner } from '@/types/domain';

const router = useRouter();
const wishlist = useWishlistStore();

const tab = ref<'designs' | 'fabrics' | 'fashioners'>('designs');

const allDesigns = ref<Design[]>([]);
const allFabrics = ref<Fabric[]>([]);
const allFashioners = ref<Fashioner[]>([]);
const loading = ref(true);

onMounted(async () => {
  loading.value = true;
  [allDesigns.value, allFabrics.value, allFashioners.value] = await Promise.all([
    designsApi.list(),
    fabricsApi.list(),
    fashionersApi.list(),
  ]);
  loading.value = false;
});

const savedDesigns = computed(() => allDesigns.value.filter((d) => wishlist.designs.includes(d.id)));
const savedFabrics = computed(() => allFabrics.value.filter((f) => wishlist.fabrics.includes(f.id)));
const savedFashioners = computed(() =>
  allFashioners.value.filter((f) => wishlist.fashioners.includes(f.id)),
);

const counts = computed(() => ({
  designs: savedDesigns.value.length,
  fabrics: savedFabrics.value.length,
  fashioners: savedFashioners.value.length,
}));

function openDesign(id: string) {
  void router.push(`/designs/${id}`);
}
function openFabric(id: string) {
  void router.push(`/marketplace/${id}`);
}
function openFashioner(id: string) {
  void router.push(`/fashioners/${id}`);
}

const tabs = [
  { key: 'designs' as const, label: 'Designs' },
  { key: 'fabrics' as const, label: 'Fabrics' },
  { key: 'fashioners' as const, label: 'Fashioners' },
];
</script>

<template>
  <section class="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-line px-5 pt-3.5 pb-3 flex items-center justify-between">
    <BackButton fallback="/sewee/profile" />
    <h1 class="text-base font-bold text-ink-1">Wishlist</h1>
    <span class="w-9 h-9" />
  </section>

  <AppTabs
    :model-value="tab"
    :tabs="tabs.map((t) => ({ ...t, badge: counts[t.key] }))"
    @update:model-value="(v) => (tab = v)"
  />

  <section v-if="loading" class="px-5 py-4">
    <div v-if="tab === 'designs'" class="grid grid-cols-2 gap-3">
      <DesignCardSkeleton v-for="i in 4" :key="i" />
    </div>
    <div v-else-if="tab === 'fabrics'" class="grid grid-cols-2 gap-2.5">
      <FabricCardSkeleton v-for="i in 4" :key="i" />
    </div>
    <div v-else class="grid grid-cols-2 gap-3">
      <FashionerCardSkeleton v-for="i in 4" :key="i" />
    </div>
  </section>

  <!-- Designs -->
  <section v-else-if="tab === 'designs'" class="px-5 py-4">
    <AppEmptyState
      v-if="!savedDesigns.length"
      icon="wishlist"
      title="No designs saved yet"
      body="Tap the heart on any design to save it here for inspiration or to share with a fashioner later."
    />
    <div v-else class="grid grid-cols-2 gap-3 stagger">
      <div v-for="d in savedDesigns" :key="d.id" class="cursor-pointer" @click="openDesign(d.id)">
        <DesignCard :design="d" class="!w-full !h-[260px]" @toggle-bookmark="wishlist.toggleDesign" />
      </div>
    </div>
  </section>

  <!-- Fabrics -->
  <section v-else-if="tab === 'fabrics'" class="px-5 py-4">
    <AppEmptyState
      v-if="!savedFabrics.length"
      icon="fabric"
      title="No fabrics saved yet"
      body="Browse the marketplace and bookmark fabrics you might want to send to your fashioner."
    />
    <div v-else class="grid grid-cols-2 gap-2.5 stagger">
      <article
        v-for="f in savedFabrics"
        :key="f.id"
        class="bg-white border border-line rounded-[18px] overflow-hidden cursor-pointer hover:border-gold transition-colors"
        @click="openFabric(f.id)"
      >
        <div class="h-[110px] relative overflow-hidden bg-warm">
          <img :src="squareImage(`fabric-${f.id}`)" :alt="f.name" loading="lazy" class="absolute inset-0 w-full h-full object-cover" />
          <div class="absolute inset-0 mix-blend-multiply opacity-60" :style="{ background: f.swatch }" />
        </div>
        <div class="px-3 py-2.5">
          <div class="text-xs font-bold text-ink-1 truncate">{{ f.name }}</div>
          <div class="text-[11px] font-extrabold text-navy-1 mt-0.5">{{ formatNaira(f.pricePerUnit) }}</div>
        </div>
      </article>
    </div>
  </section>

  <!-- Fashioners -->
  <section v-else class="px-5 py-4">
    <AppEmptyState
      v-if="!savedFashioners.length"
      icon="wishlist"
      title="No fashioners followed"
      body="Follow fashioners whose work you love — you'll see updates from them and they'll surface first when you search."
    />
    <div v-else class="grid grid-cols-2 gap-3 stagger">
      <FashionerCard
        v-for="f in savedFashioners"
        :key="f.id"
        :fashioner="f"
        class="!w-full"
        @click="openFashioner(f.id)"
      />
    </div>
  </section>
</template>
