<script setup lang="ts">
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useRequest, usePagination } from '@/services/alova';
import { invalidateCache } from 'alova';
import { adminApi } from '@/services/api/admin';
import { useAdminAction } from '@/composables/useAdminAction';
import { useInfiniteScroll } from '@/composables/useInfiniteScroll';
import { formatNaira } from '@/utils/format';
import AdminPageHeader from '@/components/admin/AdminPageHeader.vue';
import AdminAvatar from '@/components/admin/AdminAvatar.vue';

const route = useRoute();
const router = useRouter();
const id = route.params.id as string;

const { data: user, loading, send } = useRequest(() => adminApi.user(id), { immediate: true });

// The user's listings can be many — paginate + infinite-scroll inside the panel.
const {
  data: listings,
  page: listingsPage,
  total: listingsTotal,
  isLastPage: listingsDone,
  fetching: listingsFetching,
} = usePagination((page, pageSize) => adminApi.userListings(id, { page, perPage: pageSize }), {
  data: (r) => r.data,
  total: (r) => r.meta.total,
  append: true,
  initialPageSize: 15,
});
const canLoadMore = computed(() => !listingsDone.value && !listingsFetching.value);
const { sentinel } = useInfiniteScroll(() => listingsPage.value++, canLoadMore);

async function reload(): Promise<void> {
  await invalidateCache(adminApi.user(id));
  await send();
}

const suspended = computed(() => !!user.value?.suspendedAt);

const { run: suspend } = useAdminAction(
  () => adminApi.suspendUser(id, 'Admin action'),
  'Account suspended',
  reload,
);
const { run: reactivate } = useAdminAction(
  () => adminApi.reactivateUser(id),
  'Account reactivated',
  reload,
);
const { run: logout } = useAdminAction(() => adminApi.forceLogout(id), 'Sessions revoked', reload);

function fmt(iso: string | null): string {
  return iso ? new Date(iso).toLocaleString() : '—';
}
function date(iso: string): string {
  return new Date(iso).toLocaleDateString();
}
</script>

<template>
  <section class="px-8 py-6 max-w-4xl mx-auto">
    <div v-if="loading && !user" class="text-ink-3 text-sm py-10">Loading…</div>
    <template v-else-if="user">
      <AdminPageHeader :title="user.name" :sub="user.email" back="/admin/users">
        <template #actions>
          <button
            v-if="!suspended"
            class="inline-flex items-center gap-1.5 bg-coral-light text-coral text-sm font-bold px-3 py-2 rounded-btn hover:bg-coral/20"
            @click="suspend(undefined)"
          >
            <i class="ri-forbid-2-line" /> Suspend
          </button>
          <button
            v-else
            class="inline-flex items-center gap-1.5 bg-teal-light text-teal text-sm font-bold px-3 py-2 rounded-btn hover:bg-teal/20"
            @click="reactivate(undefined)"
          >
            <i class="ri-check-line" /> Reactivate
          </button>
          <button
            class="inline-flex items-center gap-1.5 border border-line bg-white text-ink-2 text-sm font-bold px-3 py-2 rounded-btn hover:bg-warm"
            @click="logout(undefined)"
          >
            <i class="ri-logout-circle-line" /> Log out
          </button>
        </template>
      </AdminPageHeader>

      <!-- Identity banner -->
      <div class="flex items-center gap-4 bg-white border border-line rounded-card p-4 mb-4">
        <AdminAvatar :name="user.name" :src="user.avatarUrl" :size="64" />
        <div class="min-w-0">
          <div class="font-display text-xl font-extrabold text-navy-1">{{ user.name }}</div>
          <div class="text-sm text-ink-3">{{ user.email }}</div>
          <div class="text-[11px] text-ink-3 mt-1 capitalize">Primary role: {{ user.role }}</div>
        </div>
      </div>

      <div
        v-if="suspended"
        class="bg-coral-light border border-coral/30 rounded-card px-4 py-3 mb-4"
      >
        <div class="font-semibold text-coral text-sm">Account suspended</div>
        <div class="text-xs text-ink-2 mt-0.5">
          {{ user.suspensionReason || 'No reason recorded.' }}
        </div>
      </div>

      <!-- Accounts (multi-account: client + creator) -->
      <div class="bg-white border border-line rounded-card p-4 mb-4">
        <div class="text-[11px] font-bold text-ink-3 uppercase tracking-wider mb-3">
          Accounts <span class="text-ink-3/60">({{ user.accounts.length }})</span>
        </div>
        <div v-if="!user.accounts.length" class="text-sm text-ink-3">No profiles.</div>
        <div v-else class="grid grid-cols-2 gap-3">
          <div
            v-for="a in user.accounts"
            :key="a.id"
            class="flex items-center gap-3 border border-line rounded-xl p-3"
          >
            <AdminAvatar :name="user.name" :src="a.avatarUrl" :size="40" />
            <div class="min-w-0">
              <div class="font-semibold text-ink-1 capitalize flex items-center gap-1.5">
                <i :class="a.type === 'creator' ? 'ri-scissors-cut-line' : 'ri-user-line'" />
                {{ a.type }}
              </div>
              <div v-if="a.type === 'creator'" class="text-[11px] text-ink-3">
                ★ {{ (a.rating ?? 0).toFixed(1)
                }}<span v-if="a.specialisms?.length"> · {{ a.specialisms.join(', ') }}</span>
              </div>
              <div class="text-[10px] font-mono text-ink-3/70 truncate">{{ a.id }}</div>
            </div>
          </div>
        </div>
      </div>

      <div class="grid grid-cols-2 gap-4">
        <div class="bg-white border border-line rounded-card p-4">
          <div class="text-[11px] font-bold text-ink-3 uppercase tracking-wider mb-3">Account</div>
          <dl class="grid gap-2 text-sm">
            <div class="flex justify-between gap-3">
              <dt class="text-ink-3">User id</dt>
              <dd class="font-mono text-[11px] text-ink-2">{{ user.id }}</dd>
            </div>
            <div class="flex justify-between gap-3">
              <dt class="text-ink-3">Phone</dt>
              <dd>{{ user.phone || '—' }}</dd>
            </div>
            <div class="flex justify-between gap-3">
              <dt class="text-ink-3">Joined</dt>
              <dd>{{ fmt(user.createdAt) }}</dd>
            </div>
          </dl>
        </div>

        <div class="bg-white border border-line rounded-card p-4">
          <div class="text-[11px] font-bold text-ink-3 uppercase tracking-wider mb-3">
            Verification
          </div>
          <dl class="grid gap-2 text-sm">
            <div class="flex justify-between gap-3">
              <dt class="text-ink-3">Email verified</dt>
              <dd>{{ fmt(user.emailVerifiedAt) }}</dd>
            </div>
            <div class="flex justify-between gap-3">
              <dt class="text-ink-3">Phone verified</dt>
              <dd>{{ fmt(user.phoneVerifiedAt) }}</dd>
            </div>
          </dl>
        </div>
      </div>

      <!-- Entitlements -->
      <div class="bg-white border border-line rounded-card p-4 mt-4">
        <div class="text-[11px] font-bold text-ink-3 uppercase tracking-wider mb-3">
          Entitlements
        </div>
        <div v-if="!user.entitlements.length" class="text-sm text-ink-3">
          No active entitlements.
        </div>
        <ul v-else class="grid gap-2">
          <li
            v-for="(e, i) in user.entitlements"
            :key="i"
            class="flex items-center justify-between text-sm border-b border-line last:border-0 pb-2 last:pb-0"
          >
            <span class="font-semibold capitalize">{{ e.audience }}</span>
            <span class="text-ink-3"
              >{{ e.status }}<span v-if="e.expiresAt"> · expires {{ fmt(e.expiresAt) }}</span></span
            >
          </li>
        </ul>
      </div>

      <!-- Associated content -->
      <div class="grid grid-cols-3 gap-4 mt-4">
        <div class="bg-white border border-line rounded-card p-4">
          <div class="text-[11px] font-bold text-ink-3 uppercase tracking-wider mb-3">
            <i class="ri-store-2-line" /> Listings
            <span class="text-ink-3/60">({{ listingsTotal ?? 0 }})</span>
          </div>
          <div v-if="!listings.length && !listingsFetching" class="text-sm text-ink-3">None.</div>
          <!-- Scrolls within its own container; infinite-loads more as you reach the end. -->
          <div v-else class="max-h-64 overflow-y-auto -mx-1 px-1">
            <ul class="grid gap-1.5">
              <li
                v-for="l in listings"
                :key="l.id"
                class="flex items-center justify-between text-sm cursor-pointer hover:text-navy-1"
                @click="router.push(`/admin/listings/${l.id}`)"
              >
                <span class="truncate">{{ l.name }}</span>
                <span class="text-ink-3 shrink-0 ml-2">{{ formatNaira(l.price) }}</span>
              </li>
            </ul>
            <div ref="sentinel" class="h-2" />
            <div v-if="listingsFetching" class="text-center text-[11px] text-ink-3 py-1">
              Loading…
            </div>
          </div>
        </div>

        <div class="bg-white border border-line rounded-card p-4">
          <div class="text-[11px] font-bold text-ink-3 uppercase tracking-wider mb-3">
            <i class="ri-customer-service-2-line" /> Support
            <span class="text-ink-3/60">({{ user.supportTickets.length }})</span>
          </div>
          <div v-if="!user.supportTickets.length" class="text-sm text-ink-3">None.</div>
          <ul v-else class="grid gap-1.5">
            <li
              v-for="t in user.supportTickets"
              :key="t.id"
              class="text-sm cursor-pointer hover:text-navy-1"
              @click="router.push(`/admin/support/${t.id}`)"
            >
              <div class="flex items-center justify-between">
                <span class="truncate">{{ t.subject || t.kind }}</span>
                <span class="text-[11px] text-ink-3 shrink-0 ml-2">{{ t.status }}</span>
              </div>
              <div class="text-[10px] text-ink-3/70">{{ date(t.createdAt) }}</div>
            </li>
          </ul>
        </div>

        <div class="bg-white border border-line rounded-card p-4">
          <div class="text-[11px] font-bold text-ink-3 uppercase tracking-wider mb-3">
            <i class="ri-scales-3-line" /> Disputes
            <span class="text-ink-3/60">({{ user.disputes.length }})</span>
          </div>
          <div v-if="!user.disputes.length" class="text-sm text-ink-3">None.</div>
          <ul v-else class="grid gap-1.5">
            <li
              v-for="d in user.disputes"
              :key="d.id"
              class="text-sm cursor-pointer hover:text-navy-1"
              @click="router.push(`/admin/disputes/${d.id}`)"
            >
              <div class="flex items-center justify-between">
                <span class="truncate">{{ d.category }}</span>
                <span class="text-[11px] text-ink-3 shrink-0 ml-2">{{ d.status }}</span>
              </div>
              <div class="text-[10px] text-ink-3/70">{{ date(d.createdAt) }}</div>
            </li>
          </ul>
        </div>
      </div>
    </template>
  </section>
</template>
