<script setup lang="ts">
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import { useRequest } from '@/services/alova';
import { invalidateCache } from 'alova';
import { adminApi } from '@/services/api/admin';
import { useAdminAction } from '@/composables/useAdminAction';
import { formatNaira } from '@/utils/format';
import AdminPageHeader from '@/components/admin/AdminPageHeader.vue';
import AdminAvatar from '@/components/admin/AdminAvatar.vue';

const route = useRoute();
const id = route.params.id as string;

const {
  data: listing,
  loading,
  send,
} = useRequest(() => adminApi.listing(id), { immediate: true });

async function reload(): Promise<void> {
  await invalidateCache(adminApi.listing(id));
  await send();
}
const live = computed(() => !listing.value?.takenDownAt);

const { run: unpublish } = useAdminAction(
  () => adminApi.unpublishListing(id),
  'Listing unpublished',
  reload,
);
const { run: publish } = useAdminAction(
  () => adminApi.publishListing(id),
  'Listing published',
  reload,
);

function fmt(iso: string | null): string {
  return iso ? new Date(iso).toLocaleString() : '—';
}
</script>

<template>
  <section class="px-8 py-6 max-w-3xl mx-auto">
    <div v-if="loading && !listing" class="text-ink-3 text-sm py-10">Loading…</div>
    <template v-else-if="listing">
      <AdminPageHeader
        :title="listing.name"
        :sub="`${listing.kind}${listing.category ? ' · ' + listing.category : ''}`"
        back="/admin/listings"
      >
        <template #actions>
          <button
            v-if="live"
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
          <div class="text-[11px] font-bold text-ink-3 uppercase tracking-wider mb-3">Listing</div>
          <dl class="grid gap-2 text-sm">
            <div class="flex justify-between gap-3">
              <dt class="text-ink-3">Price</dt>
              <dd class="font-display font-extrabold text-navy-1">
                {{ formatNaira(listing.price) }}
              </dd>
            </div>
            <div class="flex justify-between gap-3">
              <dt class="text-ink-3">Sold</dt>
              <dd>{{ listing.soldCount }}</dd>
            </div>
            <div class="flex justify-between gap-3">
              <dt class="text-ink-3">Status</dt>
              <dd :class="live ? 'text-teal font-semibold' : 'text-coral font-semibold'">
                {{ live ? 'Published' : 'Unpublished' }}
              </dd>
            </div>
            <div v-if="!live" class="flex justify-between gap-3">
              <dt class="text-ink-3">Taken down</dt>
              <dd>{{ fmt(listing.takenDownAt) }}</dd>
            </div>
          </dl>
        </div>

        <div class="bg-white border border-line rounded-card p-4">
          <div class="text-[11px] font-bold text-ink-3 uppercase tracking-wider mb-3">Seller</div>
          <div
            class="flex items-center gap-3 cursor-pointer hover:opacity-80"
            @click="$router.push(`/admin/users/${listing.sellerId}`)"
          >
            <AdminAvatar :name="listing.sellerName" :src="listing.sellerAvatarUrl" :size="44" />
            <div class="min-w-0">
              <div class="font-semibold text-ink-1 truncate">
                {{ listing.sellerName || 'Unknown' }}
              </div>
              <div class="text-xs text-ink-3 truncate">
                {{ listing.sellerEmail || listing.sellerId }}
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Recent orders for this listing -->
      <div class="bg-white border border-line rounded-card p-4 mt-4">
        <div class="text-[11px] font-bold text-ink-3 uppercase tracking-wider mb-3">
          Recent orders <span class="text-ink-3/60">({{ listing.orders?.length ?? 0 }})</span>
        </div>
        <div v-if="!listing.orders?.length" class="text-sm text-ink-3">No orders yet.</div>
        <ul v-else class="divide-y divide-line">
          <li
            v-for="o in listing.orders"
            :key="o.id"
            class="flex items-center justify-between py-2 text-sm"
          >
            <span class="text-ink-2"
              >×{{ o.quantity }} · <span class="text-ink-3">{{ o.status }}</span></span
            >
            <span class="flex items-center gap-3">
              <span class="font-semibold">{{ formatNaira(o.total) }}</span>
              <span class="text-[11px] text-ink-3">{{
                new Date(o.createdAt).toLocaleDateString()
              }}</span>
            </span>
          </li>
        </ul>
      </div>
    </template>
  </section>
</template>
