<script setup lang="ts">
// Seller rentals dashboard. Tabbed: My items (the rental catalog the seller
// has listed) / Active rentals out (incoming bookings still in flight).
// Tap a "My items" row → SellerRentalDetailPage to manage one item +
// its bookings. "+ New listing" button in the header.
defineOptions({ name: 'SellerRentalsListPage' });
import { computed, ref } from 'vue';
import { RouterLink, useRouter } from 'vue-router';
import { useRequest } from '@/services/alova';
import { usePageRefresh } from '@/composables/usePageRefresh';
import AppTabs from '@/components/ui/AppTabs.vue';
import AppEmptyState from '@/components/ui/AppEmptyState.vue';
import { rentalsApi } from '@/services/api/rentals';
import { formatNaira, formatTimeAgo } from '@/utils/format';
import type { Rental, RentalItem, RentalStatus } from '@/types/domain';

const router = useRouter();

const { data: myItems, send: reloadItems } = useRequest(() => rentalsApi.sellerItems(), {
  immediate: true,
  initialData: [] as RentalItem[],
});
const { data: incoming, send: reloadIncoming } = useRequest(() => rentalsApi.sellerBookings(), {
  immediate: true,
  initialData: [] as Rental[],
});

const tab = ref<'items' | 'active'>('items');

function isActive(r: Rental): boolean {
  return r.status === 'confirmed' || r.status === 'collected' || r.status === 'overdue';
}
const activeIncoming = computed(() => incoming.value.filter(isActive));

const counts = computed(() => ({
  items: myItems.value.length,
  active: activeIncoming.value.length,
}));

function statusTone(s: RentalStatus): string {
  if (s === 'confirmed') return 'bg-teal-light text-teal';
  if (s === 'collected') return 'bg-gold-light text-gold-dark';
  if (s === 'overdue') return 'bg-coral-light text-coral';
  if (s === 'returned') return 'bg-warm text-ink-2';
  return 'bg-warm text-ink-3';
}

function openCreate() {
  void router.push('/seller/rentals/new');
}

function bookingsCountFor(itemId: string): number {
  return incoming.value.filter((r) => r.itemId === itemId && isActive(r)).length;
}

usePageRefresh(() => Promise.all([reloadItems(), reloadIncoming()]));
</script>

<template>
  <section
    class="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-line px-5 pt-3.5 pb-3 flex items-center justify-between"
  >
    <span class="w-9 h-9" />
    <h1 class="text-base font-bold text-ink-1">Rentals</h1>
    <button
      type="button"
      class="itta-top-bar-btn bg-navy-1 text-white"
      aria-label="New rental item"
      @click="openCreate"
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
  </section>

  <AppTabs
    v-model="tab"
    :tabs="[
      { key: 'items', label: 'My items', badge: counts.items },
      { key: 'active', label: 'Active rentals', badge: counts.active },
    ]"
  />

  <!-- My items tab -->
  <template v-if="tab === 'items'">
    <AppEmptyState
      v-if="!myItems.length"
      icon="orders"
      title="No rental items yet"
      body="Tap + up top to list your first piece. Tiaras, veils, gowns, all the bridal essentials."
    />

    <section v-else class="py-2 bg-white">
      <RouterLink
        v-for="item in myItems"
        :key="item.id"
        :to="`/seller/rentals/${item.id}`"
        class="block bg-white border-b border-line/50 px-5 py-3.5 flex items-center gap-3 hover:bg-warm/40 transition-colors"
      >
        <div
          class="w-14 h-14 rounded-[12px] overflow-hidden bg-warm flex-shrink-0"
          :style="{ background: item.swatch }"
        >
          <img
            v-if="item.imageUrl"
            :src="item.imageUrl"
            :alt="item.name"
            loading="lazy"
            class="w-full h-full object-cover"
          />
        </div>
        <div class="min-w-0 flex-1">
          <div class="text-sm font-bold text-ink-1 truncate">{{ item.name }}</div>
          <div class="text-[11px] text-ink-3 mt-0.5">
            {{ item.category }} · {{ item.fashionId }}
          </div>
          <div class="text-sm font-bold text-navy-1 font-display mt-0.5 tabular-nums">
            {{ formatNaira(item.pricePerDay)
            }}<span class="text-[10px] text-ink-3 font-normal">/day</span>
          </div>
        </div>
        <div class="text-right shrink-0">
          <div
            v-if="bookingsCountFor(item.id) > 0"
            class="text-[10px] font-bold bg-gold-light text-gold-dark px-2 py-0.5 rounded-md mb-1"
          >
            {{ bookingsCountFor(item.id) }} active
          </div>
          <span class="text-[10px] text-ink-3">›</span>
        </div>
      </RouterLink>
    </section>
  </template>

  <!-- Active rentals tab -->
  <template v-else>
    <AppEmptyState
      v-if="!activeIncoming.length"
      icon="orders"
      title="No active rentals"
      body="Bookings against your items will appear here once a client pays."
    />

    <section v-else class="py-2 bg-white">
      <RouterLink
        v-for="r in activeIncoming"
        :key="r.id"
        :to="`/seller/rentals/${r.itemId}`"
        class="block bg-white border-b border-line/50 px-5 py-3.5 hover:bg-warm/40 transition-colors"
      >
        <header class="flex items-center gap-3 mb-2">
          <div
            class="w-10 h-10 rounded-[12px] overflow-hidden bg-warm flex-shrink-0"
            :style="{ background: r.itemSnapshot.swatch }"
          >
            <img
              v-if="r.itemSnapshot.imageUrl"
              :src="r.itemSnapshot.imageUrl"
              :alt="r.itemSnapshot.name"
              loading="lazy"
              class="w-full h-full object-cover"
            />
          </div>
          <div class="min-w-0 flex-1">
            <div class="text-sm font-bold text-ink-1 truncate">{{ r.itemSnapshot.name }}</div>
            <div class="text-[11px] text-ink-3 mt-0.5">
              {{ formatTimeAgo(r.createdAt) }} · {{ r.fashionId }}
            </div>
          </div>
          <span
            :class="[
              'text-[9px] font-bold px-2 py-0.5 rounded-md tracking-wider uppercase',
              statusTone(r.status),
            ]"
          >
            {{ r.status }}
          </span>
        </header>
        <div class="flex items-end justify-between">
          <div class="text-[11px] text-ink-3">{{ r.startDate }} → {{ r.endDate }}</div>
          <span class="text-base font-bold font-display text-navy-1 tabular-nums">
            {{ formatNaira(r.total) }}
          </span>
        </div>
      </RouterLink>
    </section>
  </template>
</template>
