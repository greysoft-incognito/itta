<script setup lang="ts">
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { usePagination } from '@/services/alova';
import { adminApi } from '@/services/api/admin';
import { useAdminAction } from '@/composables/useAdminAction';
import { formatNaira } from '@/utils/format';
import AdminPagination from '@/components/admin/AdminPagination.vue';

const router = useRouter();
const tab = ref<'items' | 'bookings'>('items');

// ── Items ──────────────────────────────────────────────────────────────
const itemStatus = ref('');
const {
  data: items,
  loading: itemsLoading,
  page: itemPage,
  pageCount: itemPageCount,
  total: itemTotal,
  pageSize: itemPageSize,
  fetching: itemFetching,
  reload: reloadItems,
} = usePagination(
  (page, pageSize) =>
    adminApi.rentalItems({ page, perPage: pageSize, status: itemStatus.value || undefined }),
  {
    data: (res) => res.data,
    total: (res) => res.meta.total,
    initialPageSize: 25,
    watchingStates: [itemStatus],
  },
);

const { run: unpublish } = useAdminAction(
  (id: string) => adminApi.unpublishRentalItem(id),
  'Rental item unpublished',
  reloadItems,
);
const { run: publish } = useAdminAction(
  (id: string) => adminApi.publishRentalItem(id),
  'Rental item published',
  reloadItems,
);

// ── Bookings ───────────────────────────────────────────────────────────
const bookingStatus = ref('');
const {
  data: bookings,
  loading: bookingsLoading,
  page: bookingPage,
  pageCount: bookingPageCount,
  total: bookingTotal,
  pageSize: bookingPageSize,
  fetching: bookingFetching,
} = usePagination(
  (page, pageSize) =>
    adminApi.rentalBookings({ page, perPage: pageSize, status: bookingStatus.value || undefined }),
  {
    data: (res) => res.data,
    total: (res) => res.meta.total,
    initialPageSize: 25,
    watchingStates: [bookingStatus],
  },
);

const BOOKING_STATUSES = [
  'pending_payment',
  'confirmed',
  'collected',
  'returned',
  'inspecting',
  'completed',
  'damage_claimed',
  'disputed',
  'overdue',
  'cancelled',
];

function openItem(id: string) {
  void router.push('/admin/rentals/' + id);
}
function statusTone(s: string): string {
  if (s === 'completed' || s === 'confirmed') return 'text-teal';
  if (s === 'disputed' || s === 'damage_claimed' || s === 'overdue')
    return 'text-coral font-semibold';
  if (s === 'cancelled') return 'text-ink-3';
  return 'text-ink-2';
}
</script>

<template>
  <section class="px-8 py-6">
    <h1 class="font-display text-2xl font-bold text-navy-1 mb-4">Rentals</h1>

    <div class="flex gap-2 mb-4">
      <button
        :class="[
          'px-3.5 py-1.5 rounded-full text-sm font-bold border transition-colors',
          tab === 'items'
            ? 'bg-navy-1 text-white border-navy-1'
            : 'bg-white text-ink-2 border-line',
        ]"
        @click="tab = 'items'"
      >
        Items
      </button>
      <button
        :class="[
          'px-3.5 py-1.5 rounded-full text-sm font-bold border transition-colors',
          tab === 'bookings'
            ? 'bg-navy-1 text-white border-navy-1'
            : 'bg-white text-ink-2 border-line',
        ]"
        @click="tab = 'bookings'"
      >
        Bookings
      </button>
    </div>

    <!-- Items tab -->
    <template v-if="tab === 'items'">
      <select
        v-model="itemStatus"
        class="bg-white border border-line rounded-btn px-3 py-2 text-sm mb-4"
      >
        <option value="">All</option>
        <option value="published">Published</option>
        <option value="unpublished">Unpublished</option>
      </select>

      <div class="bg-white border border-line rounded-card overflow-hidden">
        <table class="w-full text-sm">
          <thead class="bg-warm text-ink-3 text-[11px] uppercase tracking-wider">
            <tr>
              <th class="text-left px-4 py-2.5">Name</th>
              <th class="text-left px-4 py-2.5">Seller</th>
              <th class="text-left px-4 py-2.5">Category</th>
              <th class="text-left px-4 py-2.5">Per day</th>
              <th class="text-left px-4 py-2.5">State</th>
              <th class="px-4 py-2.5"></th>
            </tr>
          </thead>
          <tbody class="divide-y divide-line">
            <tr
              v-for="i in items"
              :key="i.id"
              class="hover:bg-warm/40 cursor-pointer"
              @click="openItem(i.id)"
            >
              <td class="px-4 py-2.5 font-semibold text-ink-1">{{ i.name }}</td>
              <td class="px-4 py-2.5 text-ink-2 truncate">{{ i.sellerName || '-' }}</td>
              <td class="px-4 py-2.5 text-ink-3">{{ i.category }}</td>
              <td class="px-4 py-2.5 text-ink-2">{{ formatNaira(i.pricePerDay) }}</td>
              <td class="px-4 py-2.5">
                <span :class="i.published ? 'text-teal' : 'text-coral font-semibold'">
                  {{ i.published ? 'Published' : 'Unpublished' }}
                </span>
              </td>
              <td class="px-4 py-2.5 text-right" @click.stop>
                <button
                  v-if="i.published"
                  class="text-xs font-bold text-coral"
                  @click="unpublish(i.id)"
                >
                  Unpublish
                </button>
                <button v-else class="text-xs font-bold text-teal" @click="publish(i.id)">
                  Publish
                </button>
              </td>
            </tr>
            <tr v-if="!items.length && !itemsLoading">
              <td colspan="6" class="px-4 py-6 text-center text-ink-3">No rental items.</td>
            </tr>
          </tbody>
        </table>
      </div>

      <AdminPagination
        v-model:page="itemPage"
        :page-count="itemPageCount"
        :total="itemTotal"
        :page-size="itemPageSize"
        :disabled="itemFetching"
      />
    </template>

    <!-- Bookings tab -->
    <template v-else>
      <select
        v-model="bookingStatus"
        class="bg-white border border-line rounded-btn px-3 py-2 text-sm mb-4"
      >
        <option value="">All statuses</option>
        <option v-for="s in BOOKING_STATUSES" :key="s" :value="s">
          {{ s.replace(/_/g, ' ') }}
        </option>
      </select>

      <div class="bg-white border border-line rounded-card overflow-hidden">
        <table class="w-full text-sm">
          <thead class="bg-warm text-ink-3 text-[11px] uppercase tracking-wider">
            <tr>
              <th class="text-left px-4 py-2.5">Booking</th>
              <th class="text-left px-4 py-2.5">Item</th>
              <th class="text-left px-4 py-2.5">Window</th>
              <th class="text-left px-4 py-2.5">Total</th>
              <th class="text-left px-4 py-2.5">Status</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-line">
            <tr v-for="b in bookings" :key="b.id" class="hover:bg-warm/40">
              <td class="px-4 py-2.5 text-ink-3 font-mono text-[11px]">{{ b.fashionId }}</td>
              <td class="px-4 py-2.5 font-semibold text-ink-1 truncate">
                {{ b.itemSnapshot.name }}
              </td>
              <td class="px-4 py-2.5 text-ink-3">{{ b.startDate }} → {{ b.endDate }}</td>
              <td class="px-4 py-2.5 text-ink-2">{{ formatNaira(b.total) }}</td>
              <td class="px-4 py-2.5">
                <span :class="statusTone(b.status)">{{ b.status.replace(/_/g, ' ') }}</span>
              </td>
            </tr>
            <tr v-if="!bookings.length && !bookingsLoading">
              <td colspan="5" class="px-4 py-6 text-center text-ink-3">No bookings.</td>
            </tr>
          </tbody>
        </table>
      </div>

      <AdminPagination
        v-model:page="bookingPage"
        :page-count="bookingPageCount"
        :total="bookingTotal"
        :page-size="bookingPageSize"
        :disabled="bookingFetching"
      />
    </template>
  </section>
</template>
