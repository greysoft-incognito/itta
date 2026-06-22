<script setup lang="ts">
import { ref } from 'vue';
import { usePagination } from '@/services/alova';
import { adminApi } from '@/services/api/admin';
import AdminPagination from '@/components/admin/AdminPagination.vue';
import { useRouter } from 'vue-router';
import { useAdminAction } from '@/composables/useAdminAction';
import { formatNaira } from '@/utils/format';
import AdminAvatar from '@/components/admin/AdminAvatar.vue';

const status = ref('');

const router = useRouter();
function open(id: string) {
  void router.push('/admin/listings/' + id);
}

const {
  data: listings,
  loading,
  page,
  pageCount,
  total,
  pageSize,
  fetching,
  reload,
} = usePagination(
  (page, pageSize) =>
    adminApi.listings({
      page,
      perPage: pageSize,
      status: status.value || undefined,
    }),
  {
    data: (res) => res.data,
    total: (res) => res.meta.total,
    initialPageSize: 25,
    watchingStates: [status],
  },
);

const { run: unpublish } = useAdminAction(
  (id: string) => adminApi.unpublishListing(id),
  'Listing unpublished',
  reload,
);

const { run: publish } = useAdminAction(
  (id: string) => adminApi.publishListing(id),
  'Listing published',
  reload,
);
</script>

<template>
  <section class="px-8 py-6">
    <h1 class="font-display text-2xl font-extrabold text-navy-1 mb-4">Listings</h1>

    <select v-model="status" class="bg-white border border-line rounded-btn px-3 py-2 text-sm mb-4">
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
            <th class="text-left px-4 py-2.5">Kind</th>
            <th class="text-left px-4 py-2.5">Price</th>
            <th class="text-left px-4 py-2.5">State</th>
            <th class="px-4 py-2.5"></th>
          </tr>
        </thead>
        <tbody class="divide-y divide-line">
          <tr
            v-for="l in listings"
            :key="l.id"
            class="hover:bg-warm/40 cursor-pointer"
            @click="open(l.id)"
          >
            <td class="px-4 py-2.5 font-semibold text-ink-1">{{ l.name }}</td>
            <td class="px-4 py-2.5">
              <div class="flex items-center gap-2">
                <AdminAvatar :name="l.sellerName" :src="l.sellerAvatarUrl" :size="26" />
                <span class="text-ink-2 truncate">{{ l.sellerName || '—' }}</span>
              </div>
            </td>
            <td class="px-4 py-2.5 text-ink-3">{{ l.kind }}</td>
            <td class="px-4 py-2.5 text-ink-2">{{ formatNaira(l.price) }}</td>
            <td class="px-4 py-2.5">
              <span :class="l.takenDownAt ? 'text-coral font-semibold' : 'text-teal'">
                {{ l.takenDownAt ? 'Unpublished' : 'Published' }}
              </span>
            </td>
            <td class="px-4 py-2.5 text-right" @click.stop>
              <button
                v-if="!l.takenDownAt"
                class="text-xs font-bold text-coral"
                @click="unpublish(l.id)"
              >
                Unpublish
              </button>
              <button v-else class="text-xs font-bold text-teal" @click="publish(l.id)">
                Publish
              </button>
            </td>
          </tr>
          <tr v-if="!listings.length && !loading">
            <td colspan="6" class="px-4 py-6 text-center text-ink-3">No listings.</td>
          </tr>
        </tbody>
      </table>
    </div>

    <AdminPagination
      v-model:page="page"
      :page-count="pageCount"
      :total="total"
      :page-size="pageSize"
      :disabled="fetching"
    />
  </section>
</template>
