<script setup lang="ts">
// Client's own outgoing work, in one place:
//   Active / Completed - public sew POSTS tailors bid on, split by whether
//     they still accept bids (closed via `PATCH /sew-posts/:id/close`).
//     Read-only feed; tap a row for the post detail where owner-actions live.
//   Direct - sew REQUESTS sent straight to one tailor. These had no client
//     surface at all before: the flow submitted and dropped the user on the
//     home page, with no way to see status or cancel. Cancel lives inline
//     here because a direct request has no detail page of its own.
defineOptions({ name: 'MyRequestsPage' });
import { computed, onActivated, ref } from 'vue';
import { RouterLink, useRoute } from 'vue-router';
import TopBar from '@/components/layout/TopBar.vue';
import AppTabs from '@/components/ui/AppTabs.vue';
import AppEmptyState from '@/components/ui/AppEmptyState.vue';
import SewPostCard from '@/components/domain/SewPostCard.vue';
import SewPostCardSkeleton from '@/components/skeletons/SewPostCardSkeleton.vue';
import { useRequest } from '@/services/alova';
import { usePageRefresh } from '@/composables/usePageRefresh';
import { sewPostsApi } from '@/services/api/sew-posts';
import { directSewRequestsApi } from '@/services/api/direct-sew-requests';
import { useUiStore } from '@/stores/ui';
import { toastUserError } from '@/utils/user-error';
import { formatNaira } from '@/utils/format';
import type { SewPost, SewRequest } from '@/types/domain';

const ui = useUiStore();
const route = useRoute();
const tab = ref<'active' | 'direct' | 'completed'>('active');

/** `?tab=direct` opens the direct requests (notification links use it). */
function openLinkedTab(): void {
  if (route.query.tab === 'direct') tab.value = 'direct';
}

openLinkedTab();

const {
  data: postsRes,
  loading,
  send: reloadMine,
} = useRequest(() => sewPostsApi.mine(), {
  immediate: true,
  initialData: [],
});

// Re-entry always refreshes: this list is the owner's source of truth for
// "did my new post go live / did a post close", and it's small enough
// that an extra fetch is free.
onActivated(() => {
  openLinkedTab();
  void reloadMine();
  void reloadDirect();
});

const posts = computed<SewPost[]>(() => postsRes.value ?? []);
const activePosts = computed(() => posts.value.filter((p) => !p.closedAt));
const completedPosts = computed(() => posts.value.filter((p) => !!p.closedAt));

const visible = computed(() => (tab.value === 'active' ? activePosts.value : completedPosts.value));

// ── Direct requests (sent to one tailor, no public bidding) ──────────────
const {
  data: directRes,
  loading: directLoading,
  send: reloadDirect,
} = useRequest(() => directSewRequestsApi.list({ perPage: 50 }), {
  immediate: true,
  initialData: { data: [] },
});

const directRequests = computed<SewRequest[]>(() => directRes.value?.data ?? []);

const counts = computed(() => ({
  active: activePosts.value.length,
  direct: directRequests.value.length,
  completed: completedPosts.value.length,
}));

const DIRECT_STATUS: Record<SewRequest['status'], { label: string; tone: string }> = {
  pending: { label: 'Awaiting reply', tone: 'text-cui-warn bg-cui-warn/10' },
  accepted: { label: 'Accepted', tone: 'text-cui-ok bg-cui-ok/10' },
  declined: { label: 'Declined', tone: 'text-cui-err bg-cui-err/10' },
  cancelled: { label: 'Cancelled', tone: 'text-cui-mute bg-cui-panel' },
};

/** What the client asked to be sewn, in as many words as we actually have. */
function designSummary(r: SewRequest): string {
  if (r.design?.title) return r.design.title;

  const d = r.designReference;
  if (d.description) return d.description;
  if (d.fashionId) return `Style ${d.fashionId}`;
  if (d.kind === 'upload') return 'From your photos';
  if (d.kind === 'catalog') return 'From a catalog';
  return 'Custom piece';
}

function budgetLabel(r: SewRequest): string {
  return r.budget.kind === 'fixed' && r.budget.amount
    ? formatNaira(r.budget.amount)
    : 'Open budget';
}

const cancelling = ref<string | null>(null);

async function cancelDirect(r: SewRequest): Promise<void> {
  if (cancelling.value) return;
  cancelling.value = r.id;
  try {
    await directSewRequestsApi.cancel(r.id);
    ui.toast('Request cancelled', 'info');
    await reloadDirect();
  } catch (err) {
    toastUserError(ui, err, 'Could not cancel that request.', 'direct-request:cancel');
  } finally {
    cancelling.value = null;
  }
}

usePageRefresh(() => Promise.all([reloadMine(), reloadDirect()]));
</script>

<template>
  <TopBar title="My requests" back-fallback="/client/profile" />

  <AppTabs
    v-model="tab"
    :tabs="[
      { key: 'active', label: 'Active', badge: counts.active },
      { key: 'direct', label: 'Direct', badge: counts.direct },
      { key: 'completed', label: 'Completed', badge: counts.completed },
    ]"
  />

  <!-- ── Direct requests ─────────────────────────────────────────────── -->
  <template v-if="tab === 'direct'">
    <section v-if="directLoading && !directRequests.length" class="py-2 bg-white">
      <SewPostCardSkeleton v-for="i in 3" :key="`dsk-${i}`" variant="flat" />
    </section>

    <AppEmptyState
      v-else-if="!directRequests.length"
      icon="posts"
      title="No direct requests"
      body="When you commission a tailor from their profile, the request shows up here so you can track it."
    />

    <section v-else class="bg-white">
      <article v-for="r in directRequests" :key="r.id" class="px-5 py-4 border-b border-cui-line">
        <div class="flex items-start justify-between gap-3">
          <img
            v-if="r.design?.imageUrl"
            :src="r.design.imageUrl"
            :alt="designSummary(r)"
            loading="lazy"
            class="w-12 h-12 rounded-lg object-cover bg-cui-panel shrink-0"
          />
          <div class="min-w-0 flex-1">
            <div class="text-sm font-bold text-cui-ink truncate">{{ designSummary(r) }}</div>
            <div class="text-xs text-cui-body mt-0.5">
              <template v-if="r.tailorName">{{ r.tailorName }} · </template>{{ budgetLabel(r) }}
              <span class="text-cui-mute"> · {{ r.fashionId }}</span>
            </div>
          </div>
          <span
            :class="[
              'text-xs font-bold px-2 py-1 rounded-btn shrink-0',
              DIRECT_STATUS[r.status].tone,
            ]"
          >
            {{ DIRECT_STATUS[r.status].label }}
          </span>
        </div>

        <div class="flex items-center gap-3 mt-2.5">
          <RouterLink
            v-if="r.orderId"
            :to="`/client/orders/${r.orderId}`"
            class="text-xs font-bold text-cui-accent"
          >
            View order
          </RouterLink>
          <RouterLink
            v-if="r.tailorId"
            :to="`/tailors/${r.tailorId}`"
            class="text-xs font-bold text-cui-accent"
          >
            View tailor
          </RouterLink>
          <button
            v-if="r.status === 'pending'"
            type="button"
            class="text-xs font-bold text-cui-err disabled:opacity-50"
            :disabled="cancelling === r.id"
            @click="cancelDirect(r)"
          >
            {{ cancelling === r.id ? 'Cancelling…' : 'Cancel request' }}
          </button>
        </div>
      </article>
    </section>
  </template>

  <!-- ── Sew posts (open to bids / completed) ────────────────────────── -->
  <template v-else>
    <section v-if="loading && !posts.length" class="py-2 bg-white">
      <SewPostCardSkeleton v-for="i in 3" :key="`sk-${i}`" variant="flat" />
    </section>

    <AppEmptyState
      v-else-if="!visible.length"
      icon="posts"
      :title="tab === 'active' ? 'No active requests yet' : 'Nothing in your completed list'"
      :body="
        tab === 'active'
          ? 'Post a sew request and tailors will start bidding.'
          : 'Requests you close move here. You can reopen one for bids from its menu.'
      "
    >
      <RouterLink
        v-if="tab === 'active'"
        to="/client/posts/new"
        class="text-sm font-bold text-cui-accent"
      >
        Post a request →
      </RouterLink>
    </AppEmptyState>

    <section v-else class="bg-white">
      <RouterLink v-for="p in visible" :key="p.id" :to="`/client/posts/${p.id}`" class="block">
        <SewPostCard :post="p" variant="flat" />
      </RouterLink>
    </section>
  </template>
</template>
