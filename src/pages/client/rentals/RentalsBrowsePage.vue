<script setup lang="ts">
// Rentals browse, reached from the home quick-nav Rentals tile (via
// /client/rentals' "Browse rentals" affordance) or directly. Not a
// bottom-nav root anymore, so the header carries a BackButton. Sticky
// search composer + horizontal category strip + 2-column rental cards.
// Catalog comes from GET /rentals (rentalsApi); filtered client-side.
defineOptions({ name: 'RentalsBrowsePage' });
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useRequest } from '@/services/alova';
import BackButton from '@/components/layout/BackButton.vue';
import IconSearch from '@/components/icons/IconSearch.vue';
import AppEmptyState from '@/components/ui/AppEmptyState.vue';
import { rentalsApi } from '@/services/api/rentals';
import { rentalCategoryMeta } from '@/utils/rentals';
import { formatNaira } from '@/utils/format';
import { splitByParity } from '@/utils/feed-layout';
import type { Rental, RentalCategory, RentalItem } from '@/types/domain';

const router = useRouter();

const search = ref('');
const category = ref<RentalCategory | 'all'>('all');

// Whole published catalog, filtered client-side by chip + search (it's small).
const { data: catalog, loading } = useRequest(() => rentalsApi.list(), {
  immediate: true,
  initialData: [] as RentalItem[],
});

// The renter's own bookings drive the "My rentals" badge count.
const { data: myRentals } = useRequest(() => rentalsApi.mine(), {
  immediate: true,
  initialData: [] as Rental[],
});

const items = computed(() => {
  let list = catalog.value ?? [];
  if (category.value !== 'all') list = list.filter((i) => i.category === category.value);
  const q = search.value.trim().toLowerCase();
  if (q) {
    list = list.filter(
      (i) =>
        i.name.toLowerCase().includes(q) ||
        i.description.toLowerCase().includes(q) ||
        i.sellerName.toLowerCase().includes(q),
    );
  }
  return list;
});
const columns = computed(() => splitByParity(items.value));

const myCount = computed(() => (myRentals.value ?? []).length);

function openItem(id: string) {
  void router.push(`/rentals/${id}`);
}
</script>

<template>
  <!-- Header: back + search composer + a quick link to "My rentals"
       (matches the cart-icon pattern on marketplace). Nested page now
       (reached from home via the quick-nav tile), so the back arrow
       lands the user back where they came from. -->
  <header class="sticky top-0 z-40 bg-white px-5 py-3 flex items-center gap-2">
    <BackButton fallback="/client" />
    <div
      class="flex-1 border border-cui-line rounded-[14px] pl-3.5 pr-0.5 py-0.5 flex items-center gap-1.5 focus-within:border-cui-accent transition-colors"
    >
      <input
        v-model="search"
        type="search"
        placeholder="Search gowns, suits, accessories…"
        class="flex-1 min-w-0 bg-transparent text-xs text-cui-ink placeholder:text-cui-mute focus:outline-none"
      />
      <span
        class="w-8 h-8 rounded-[10px] bg-cui-accent text-white grid place-items-center shrink-0"
      >
        <IconSearch :size="14" />
      </span>
    </div>
    <button
      type="button"
      class="relative w-8 h-8 grid place-items-center text-cui-ink shrink-0"
      aria-label="My rentals"
      @click="router.push('/client/rentals')"
    >
      <svg
        viewBox="0 0 24 24"
        class="w-6 h-6 stroke-current fill-none"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <rect x="3" y="4" width="18" height="18" rx="2" />
        <line x1="16" y1="2" x2="16" y2="6" />
        <line x1="8" y1="2" x2="8" y2="6" />
        <line x1="3" y1="10" x2="21" y2="10" />
      </svg>
      <span
        v-if="myCount > 0"
        class="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-cui-err text-white text-[10px] font-medium grid place-items-center tabular-nums leading-none"
      >
        {{ myCount > 99 ? '99+' : myCount }}
      </span>
    </button>
  </header>

  <!-- Strap line. Sets expectations on what's rentable + how the deposit
       model works (refundable on clean return). -->
  <section class="bg-white px-5 pt-3 pb-3">
    <h1 class="font-display text-2xl text-cui-ink leading-tight">Rentals</h1>
    <p class="text-xs text-cui-mute mt-1 leading-snug">
      Wear it once, pay once. Dresses, suits, traditional pieces, jewellery, shoes and bags from
      verified vendors. Rent by the day; deposit clears back on a clean return.
    </p>
  </section>

  <!-- Category strip. Pill chips so they read as filters, not nav.
       Matches the canonical filter-chip pattern used elsewhere on the
       app: no borders, panel fill for inactive, ink for the
       active selection. -->
  <div class="bg-white px-5 pb-3 flex gap-2 overflow-x-auto no-scrollbar">
    <button
      v-for="c in rentalCategoryMeta"
      :key="c.key"
      type="button"
      :class="[
        'px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors',
        category === c.key
          ? 'bg-cui-ink text-white'
          : 'bg-cui-panel text-cui-body hover:bg-cui-line/60',
      ]"
      @click="category = c.key"
    >
      {{ c.label }}
    </button>
  </div>

  <!-- 2-column grid using the shared parity helper. Each card shows
       image · name · per-day price · seller location. Tap = open
       detail + booking. -->
  <section class="bg-white pb-8">
    <div v-if="loading && !items.length" class="px-3 pt-3 flex items-start gap-2">
      <div v-for="col in 2" :key="`sk-col-${col}`" class="flex-1 min-w-0">
        <div v-for="i in 3" :key="`sk-${col}-${i}`" class="mb-3">
          <div class="aspect-[4/5] rounded-[8px] bg-cui-panel animate-pulse" />
          <div class="h-3 w-3/4 rounded bg-cui-panel animate-pulse mt-2" />
          <div class="h-3 w-1/3 rounded bg-cui-panel animate-pulse mt-1.5" />
        </div>
      </div>
    </div>
    <AppEmptyState
      v-else-if="!items.length"
      icon="fabric"
      title="Nothing matches that filter"
      body="Clear your search or pick a different category."
    />
    <div v-else class="px-3 pt-3 flex items-start gap-2">
      <div class="flex-1 min-w-0">
        <article
          v-for="item in columns.left"
          :key="item.id"
          class="feed-item cursor-pointer"
          @click="openItem(item.id)"
        >
          <div class="aspect-[4/5] rounded-[8px] overflow-hidden bg-cui-panel relative">
            <img
              v-if="item.imageUrl"
              :src="item.imageUrl"
              :alt="item.name"
              loading="lazy"
              class="absolute inset-0 w-full h-full object-cover"
            />
            <div
              class="absolute inset-0 mix-blend-multiply opacity-30"
              :style="{ background: item.swatch }"
            />
          </div>
          <div class="px-0.5 pt-1">
            <div class="text-sm text-cui-ink leading-snug truncate" :title="item.name">
              {{ item.name }}
            </div>
            <div class="text-xs text-cui-mute truncate mt-px">{{ item.sellerName }}</div>
            <div class="flex items-baseline gap-1 mt-1">
              <span class="text-[15px] font-bold text-cui-ink tabular-nums">
                {{ formatNaira(item.pricePerDay) }}
              </span>
              <span class="text-xs text-cui-mute">/ day</span>
            </div>
          </div>
        </article>
      </div>
      <div class="flex-1 min-w-0">
        <article
          v-for="item in columns.right"
          :key="item.id"
          class="feed-item cursor-pointer"
          @click="openItem(item.id)"
        >
          <div class="aspect-[4/5] rounded-[8px] overflow-hidden bg-cui-panel relative">
            <img
              v-if="item.imageUrl"
              :src="item.imageUrl"
              :alt="item.name"
              loading="lazy"
              class="absolute inset-0 w-full h-full object-cover"
            />
            <div
              class="absolute inset-0 mix-blend-multiply opacity-30"
              :style="{ background: item.swatch }"
            />
          </div>
          <div class="px-0.5 pt-1">
            <div class="text-sm text-cui-ink leading-snug truncate" :title="item.name">
              {{ item.name }}
            </div>
            <div class="text-xs text-cui-mute truncate mt-px">{{ item.sellerName }}</div>
            <div class="flex items-baseline gap-1 mt-1">
              <span class="text-[15px] font-bold text-cui-ink tabular-nums">
                {{ formatNaira(item.pricePerDay) }}
              </span>
              <span class="text-xs text-cui-mute">/ day</span>
            </div>
          </div>
        </article>
      </div>
    </div>
  </section>
</template>
