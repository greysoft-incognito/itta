<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import BackButton from '@/components/layout/BackButton.vue';
import { fabricsApi, type FabricFilters } from '@/services/api/fabrics';
import { formatNaira } from '@/utils/format';
import { squareImage } from '@/utils/images';
import AppEmptyState from '@/components/ui/AppEmptyState.vue';
import FabricCardSkeleton from '@/components/skeletons/FabricCardSkeleton.vue';
import type { Fabric } from '@/types/domain';

const router = useRouter();

const fabrics = ref<Fabric[]>([]);
const loading = ref(true);
const search = ref('');
const category = ref<FabricFilters['category']>('all');

const categories: { key: NonNullable<FabricFilters['category']>; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'ankara', label: 'Ankara' },
  { key: 'aso-oke', label: 'Aso-Oke' },
  { key: 'lace', label: 'Lace' },
  { key: 'guinea', label: 'Guinea' },
  { key: 'silk', label: 'Silk' },
  { key: 'chiffon', label: 'Chiffon' },
  { key: 'denim', label: 'Denim' },
];

async function reload() {
  loading.value = true;
  fabrics.value = await fabricsApi.list({
    category: category.value,
    search: search.value || undefined,
  });
  loading.value = false;
}

onMounted(reload);
watch([category, search], () => {
  void reload();
});

function openFabric(id: string) {
  void router.push(`/marketplace/${id}`);
}
const filtered = computed(() => fabrics.value);
</script>

<template>
  <!-- Hero -->
  <section class="relative px-5 pt-12 pb-5 overflow-hidden text-white" style="background: linear-gradient(155deg,#2A1A08,#1A1008,#0D1B2A)">
    <div class="absolute -top-12 -right-10 w-44 h-44 rounded-full" style="background:rgba(201,168,76,0.12)" />
    <div class="relative z-10 flex items-center justify-between mb-3.5">
      <BackButton fallback="/sewee" tone="dark" />
      <h1 class="text-base font-bold">Marketplace</h1>
      <span class="w-9 h-9" />
    </div>
    <div class="relative z-10">
      <div class="font-display text-2xl mb-1">Fabrics &amp; materials</div>
      <div class="text-xs text-gold/70">Buy and ship directly to your fashioner</div>
    </div>
  </section>

  <!-- Search -->
  <div class="px-5 pt-4">
    <div class="bg-white border-[1.5px] border-line rounded-[14px] px-3.5 py-2.5 flex items-center gap-2.5 focus-within:border-gold transition-colors">
      <svg viewBox="0 0 24 24" class="w-4 h-4 stroke-ink-3 fill-none flex-shrink-0" stroke-width="2">
        <circle cx="11" cy="11" r="8" />
        <line x1="21" y1="21" x2="16.65" y2="16.65" />
      </svg>
      <input
        v-model="search"
        type="search"
        placeholder="Search fabric or seller…"
        class="flex-1 bg-transparent text-sm text-ink-1 placeholder:text-ink-3 focus:outline-none"
      />
    </div>
  </div>

  <!-- Category chips -->
  <div class="flex gap-2 px-5 py-3 overflow-x-auto no-scrollbar">
    <button
      v-for="c in categories"
      :key="c.key"
      :class="[
        'px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap border-[1.5px] transition-colors',
        category === c.key
          ? 'bg-navy-1 text-white border-navy-1'
          : 'bg-white text-ink-2 border-line hover:border-gold',
      ]"
      @click="category = c.key"
    >
      {{ c.label }}
    </button>
  </div>

  <!-- Grid -->
  <section class="px-5 pb-8">
    <div v-if="loading" class="grid grid-cols-2 gap-2.5">
      <FabricCardSkeleton v-for="i in 6" :key="i" />
    </div>
    <AppEmptyState
      v-else-if="!filtered.length"
      icon="fabric"
      title="No fabrics match"
      body="Try clearing the search or picking a different category."
    />
    <div v-else class="grid grid-cols-2 gap-2.5 stagger">
      <article
        v-for="f in filtered"
        :key="f.id"
        class="bg-white border border-line rounded-[18px] overflow-hidden cursor-pointer transition-all hover:border-gold hover:scale-[1.02]"
        @click="openFabric(f.id)"
      >
        <div class="h-[140px] relative overflow-hidden bg-warm">
          <img
            :src="squareImage(`fabric-${f.id}`)"
            :alt="f.name"
            loading="lazy"
            class="absolute inset-0 w-full h-full object-cover"
          />
          <div class="absolute inset-0 mix-blend-multiply opacity-60" :style="{ background: f.swatch }" />
          <span class="absolute top-2 left-2 text-[8.5px] font-bold text-white bg-navy-1/70 backdrop-blur px-2 py-0.5 rounded-md tracking-wider uppercase z-10">
            {{ f.category }}
          </span>
          <span class="absolute bottom-1.5 right-2 text-[8px] font-bold text-white/90 bg-navy-1/60 backdrop-blur px-1.5 py-0.5 rounded-md z-10">
            {{ f.fashionId }}
          </span>
        </div>
        <div class="px-3 py-2.5">
          <div class="text-xs font-bold text-ink-1 truncate">{{ f.name }}</div>
          <div class="text-[10px] text-ink-3 truncate mt-0.5">by {{ f.sellerName }}</div>
          <div class="text-xs font-extrabold text-navy-1 mt-1">
            {{ formatNaira(f.pricePerUnit) }}
            <span class="text-[9px] text-ink-3 font-medium">/{{ f.unit === '5 yards' ? '5 yd' : f.unit }}</span>
          </div>
        </div>
      </article>
    </div>
  </section>
</template>
