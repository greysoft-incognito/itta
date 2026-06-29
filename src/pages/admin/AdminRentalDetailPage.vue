<script setup lang="ts">
import { useRoute } from 'vue-router';
import { useRequest } from '@/services/alova';
import { invalidateCache } from 'alova';
import { adminApi } from '@/services/api/admin';
import { useAdminAction } from '@/composables/useAdminAction';
import { formatNaira } from '@/utils/format';
import AdminPageHeader from '@/components/admin/AdminPageHeader.vue';

const route = useRoute();
const id = route.params.id as string;

const {
  data: item,
  loading,
  send,
} = useRequest(() => adminApi.rentalItem(id), { immediate: true });

async function reload(): Promise<void> {
  await invalidateCache(adminApi.rentalItem(id));
  await send();
}

const { run: unpublish } = useAdminAction(
  () => adminApi.unpublishRentalItem(id),
  'Rental item unpublished',
  reload,
);
const { run: publish } = useAdminAction(
  () => adminApi.publishRentalItem(id),
  'Rental item published',
  reload,
);

function statusTone(s: string): string {
  if (s === 'completed' || s === 'confirmed') return 'text-teal';
  if (s === 'disputed' || s === 'damage_claimed' || s === 'overdue')
    return 'text-coral font-semibold';
  if (s === 'cancelled') return 'text-ink-3';
  return 'text-ink-2';
}
</script>

<template>
  <section class="px-8 py-6 max-w-3xl mx-auto">
    <div v-if="loading && !item" class="text-ink-3 text-sm py-10">Loading…</div>
    <template v-else-if="item">
      <AdminPageHeader
        :title="item.name"
        :sub="`${item.category} · ${item.fashionId}`"
        back="/admin/rentals"
      >
        <template #actions>
          <button
            v-if="item.published"
            class="inline-flex items-center gap-1.5 bg-coral-light text-coral text-sm font-bold px-3 py-2 rounded-btn hover:bg-coral/20"
            @click="unpublish(undefined)"
          >
            <i class="ri-eye-off-line" /> Unpublish
          </button>
          <button
            v-else
            class="inline-flex items-center gap-1.5 bg-teal-light text-teal text-sm font-bold px-3 py-2 rounded-btn hover:bg-teal/20"
            @click="publish(undefined)"
          >
            <i class="ri-eye-line" /> Publish
          </button>
        </template>
      </AdminPageHeader>

      <div class="grid grid-cols-2 gap-4">
        <div class="bg-white border border-line rounded-card p-4">
          <div class="text-[11px] font-bold text-ink-3 uppercase tracking-wider mb-3">Item</div>
          <dl class="grid gap-2 text-sm">
            <div class="flex justify-between gap-3">
              <dt class="text-ink-3">Per day</dt>
              <dd class="font-display font-bold text-navy-1">
                {{ formatNaira(item.pricePerDay) }}
              </dd>
            </div>
            <div class="flex justify-between gap-3">
              <dt class="text-ink-3">Deposit</dt>
              <dd>{{ formatNaira(item.deposit) }}</dd>
            </div>
            <div class="flex justify-between gap-3">
              <dt class="text-ink-3">Rental window</dt>
              <dd>{{ item.minDays }}–{{ item.maxDays }} days</dd>
            </div>
            <div class="flex justify-between gap-3">
              <dt class="text-ink-3">Status</dt>
              <dd :class="item.published ? 'text-teal font-semibold' : 'text-coral font-semibold'">
                {{ item.published ? 'Published' : 'Unpublished' }}
              </dd>
            </div>
          </dl>
        </div>

        <div class="bg-white border border-line rounded-card p-4">
          <div class="text-[11px] font-bold text-ink-3 uppercase tracking-wider mb-3">Seller</div>
          <div
            class="cursor-pointer hover:opacity-80"
            @click="$router.push(`/admin/users/${item.sellerId}`)"
          >
            <div class="font-semibold text-ink-1 truncate">{{ item.sellerName || 'Unknown' }}</div>
            <div class="text-xs text-ink-3 truncate">
              {{ item.sellerLocation || item.sellerId }}
            </div>
          </div>
          <p class="text-[13px] text-ink-2 leading-relaxed mt-3">{{ item.description }}</p>
        </div>
      </div>

      <!-- Bookings against this item -->
      <div class="bg-white border border-line rounded-card p-4 mt-4">
        <div class="text-[11px] font-bold text-ink-3 uppercase tracking-wider mb-3">
          Bookings <span class="text-ink-3/60">({{ item.bookings?.length ?? 0 }})</span>
        </div>
        <div v-if="!item.bookings?.length" class="text-sm text-ink-3">No bookings yet.</div>
        <ul v-else class="divide-y divide-line">
          <li
            v-for="b in item.bookings"
            :key="b.id"
            class="flex items-center justify-between py-2 text-sm"
          >
            <span class="text-ink-2">
              {{ b.startDate }} → {{ b.endDate }} ·
              <span :class="statusTone(b.status)">{{ b.status.replace(/_/g, ' ') }}</span>
            </span>
            <span class="flex items-center gap-3">
              <span class="font-semibold">{{ formatNaira(b.total) }}</span>
              <span class="text-[11px] text-ink-3">{{
                new Date(b.createdAt).toLocaleDateString()
              }}</span>
            </span>
          </li>
        </ul>
      </div>
    </template>
  </section>
</template>
