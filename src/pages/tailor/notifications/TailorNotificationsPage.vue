<script setup lang="ts">
// Tailor notifications, a native tui PAGE (the client keeps its slide-in
// drawer; the tailor bell routes here instead). Same category grouping +
// same-title rollup logic as the drawer, but rollups expand INLINE rather
// than pushing a client-styled group panel.
defineOptions({ name: 'TailorNotificationsPage' });
import { computed, onActivated, ref } from 'vue';
import { useRouter } from 'vue-router';
import TailorTopBar from '@/components/tailor/TailorTopBar.vue';
import TIcon, { type TIconName } from '@/components/tailor/icons/TIcon.vue';
import { notificationsApi } from '@/services/api/notifications';
import { usePagination, useRequest } from '@/services/alova';
import { useInfiniteScroll } from '@/composables/useInfiniteScroll';
import { formatTimeAgo } from '@/utils/format';
import { useUiStore } from '@/stores/ui';
import type { Notification } from '@/types/domain';

const router = useRouter();
const ui = useUiStore();

const {
  data: items,
  loading,
  page,
  isLastPage,
  fetching,
  reload,
} = usePagination(
  (page, pageSize) => notificationsApi.list(undefined, { page, perPage: pageSize }),
  {
    data: (r) => r.data,
    total: (r) => r.meta.total,
    append: true,
    initialPageSize: 15,
  },
);

// KeepAlive caches this page, refresh on re-entry so the list reflects
// arrivals since the last visit (the drawer did this on open).
let firstActivation = true;
onActivated(() => {
  if (firstActivation) {
    firstActivation = false;
    return;
  }
  reload();
});

const canLoadMore = computed(() => !isLastPage.value && !fetching.value);
const { sentinel } = useInfiniteScroll(() => {
  page.value += 1;
}, canLoadMore);

const {
  send: doMarkRead,
  onSuccess: onMarkReadSuccess,
  onError: onMarkReadError,
} = useRequest((id: string) => notificationsApi.markRead(id), { immediate: false });
onMarkReadSuccess(({ args }) => {
  const navigated = args[1];
  if (!navigated) reload();
});
onMarkReadError(() => ui.toast('Could not mark that notification as read', 'error'));

function open(n: Notification) {
  const navigated = !!n.href;
  void doMarkRead(n.id, navigated);
  if (navigated) void router.push(n.href!);
}

// Profile scoping: the backend stream is per-USER (it mixes every linked
// profile's notifications) and its read-all wipes ACROSS profiles -
// clearing here used to clear the Client side too. Until BACKEND_TODO
// §8.v ships a scoped stream, scope client-side: only tailor-role rows
// render, and "mark all" loops the visible ids instead of read-all.
const visible = computed(() => items.value.filter((n) => n.recipientRole === 'tailor'));

const markingAll = ref(false);
async function markAll() {
  if (markingAll.value) return;
  const ids = visible.value.filter((n) => !n.read).map((n) => n.id);
  if (!ids.length) return;
  markingAll.value = true;
  try {
    await Promise.all(ids.map((id) => notificationsApi.markRead(id)));
    reload();
  } catch {
    ui.toast('Could not mark all as read', 'error');
  } finally {
    markingAll.value = false;
  }
}

const unreadCount = computed(() => visible.value.filter((n) => !n.read).length);

type CategoryKey = 'orders' | 'bids' | 'requests' | 'messages' | 'system';
const CATEGORY_LABEL: Record<CategoryKey, string> = {
  orders: 'Orders',
  bids: 'Bids',
  requests: 'Requests',
  messages: 'Messages',
  system: 'Announcements',
};
function categoryOf(n: Notification): CategoryKey {
  switch (n.kind) {
    case 'order':
    case 'milestone':
      return 'orders';
    case 'bid':
      return 'bids';
    case 'request':
      return 'requests';
    case 'message':
      return 'messages';
    case 'system':
    default:
      return 'system';
  }
}

// A row is a single notification or a rollup of N same-kind/same-title
// notifications (the flood pattern). Rollups keep their full list so
// tapping expands them inline.
interface PageRow {
  topic: string;
  latest: Notification;
  all: Notification[];
  count: number;
  unreadCount: number;
}

const groups = computed(() => {
  const buckets = new Map<CategoryKey, Notification[]>();
  for (const n of visible.value) {
    const key = categoryOf(n);
    const bucket = buckets.get(key) ?? [];
    bucket.push(n);
    buckets.set(key, bucket);
  }
  const sortedGroups: { key: CategoryKey; label: string; rows: PageRow[] }[] = [];
  for (const [key, list] of buckets) {
    const subBuckets = new Map<string, Notification[]>();
    for (const n of list) {
      const k = `${n.kind}::${n.title}`;
      const arr = subBuckets.get(k) ?? [];
      arr.push(n);
      subBuckets.set(k, arr);
    }
    const rows: PageRow[] = [];
    for (const [topic, arr] of subBuckets) {
      const sorted = [...arr].sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
      rows.push({
        topic,
        latest: sorted[0]!,
        all: sorted,
        count: sorted.length,
        unreadCount: sorted.filter((n) => !n.read).length,
      });
    }
    rows.sort((a, b) => +new Date(b.latest.createdAt) - +new Date(a.latest.createdAt));
    sortedGroups.push({ key, label: CATEGORY_LABEL[key], rows });
  }
  sortedGroups.sort(
    (a, b) => +new Date(b.rows[0]!.latest.createdAt) - +new Date(a.rows[0]!.latest.createdAt),
  );
  return sortedGroups;
});

// Inline rollup expansion, replaces the drawer's pushed group panel.
const expandedTopic = ref<string | null>(null);
function openRow(row: PageRow) {
  if (row.count > 1) {
    expandedTopic.value = expandedTopic.value === row.topic ? null : row.topic;
    return;
  }
  open(row.latest);
}

const ICON_FOR: Partial<Record<Notification['kind'], TIconName>> = {
  order: 'scissors',
  milestone: 'scissors',
  bid: 'megaphone',
  request: 'inbox',
  message: 'chat',
  system: 'info',
};
</script>

<template>
  <TailorTopBar title="Notifications">
    <template #actions>
      <button
        type="button"
        class="tui-icon-btn disabled:opacity-30 disabled:cursor-not-allowed"
        :disabled="!unreadCount"
        aria-label="Mark all as read"
        title="Mark all as read"
        @click="markAll"
      >
        <TIcon name="checks" :size="20" />
      </button>
    </template>
  </TailorTopBar>

  <!-- ═══ Loading ═══ -->
  <section v-if="loading && !items.length">
    <div v-for="i in 5" :key="`sk-${i}`" class="px-5 py-4 border-b border-tui-line flex gap-3">
      <div class="tui-skeleton w-10 h-10 rounded-xl" />
      <div class="flex-1 space-y-2">
        <div class="tui-skeleton h-3 w-2/3" />
        <div class="tui-skeleton h-3 w-5/6" />
        <div class="tui-skeleton h-3 w-16" />
      </div>
    </div>
  </section>

  <!-- ═══ Empty ═══ -->
  <div v-else-if="!items.length" class="flex flex-col items-center text-center px-5 py-16">
    <div class="w-16 h-16 rounded-[20px] bg-tui-panel grid place-items-center text-tui-mute">
      <TIcon name="bell" :size="28" />
    </div>
    <h2 class="tui-h2 mt-4">Nothing yet</h2>
    <p class="tui-body mt-1 max-w-[280px]">
      We’ll let you know when there’s news on your orders, bids, or posts.
    </p>
  </div>

  <!-- ═══ Grouped feed ═══ -->
  <template v-else>
    <section class="pb-8">
      <template v-for="g in groups" :key="g.key">
        <div class="tui-eyebrow px-5 pt-6 pb-2">{{ g.label }}</div>
        <ul>
          <li v-for="row in g.rows" :key="row.topic" class="border-b border-tui-line">
            <div
              :class="[
                'px-5 py-4 cursor-pointer hover:bg-tui-panel transition-colors',
                row.unreadCount === 0 && 'opacity-75',
              ]"
              @click="openRow(row)"
            >
              <article class="flex gap-3">
                <span
                  class="w-10 h-10 rounded-xl bg-tui-accent/5 text-tui-accent grid place-items-center shrink-0 relative"
                >
                  <TIcon :name="ICON_FOR[row.latest.kind] ?? 'info'" :size="18" />
                  <span
                    v-if="row.unreadCount > 0"
                    class="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-tui-accent border border-white"
                  />
                </span>
                <div class="flex-1 min-w-0">
                  <span
                    :class="[
                      'block text-sm leading-5 text-tui-ink truncate',
                      row.unreadCount > 0 ? 'font-bold' : 'font-medium',
                    ]"
                  >
                    {{ row.latest.title }}
                  </span>
                  <p class="tui-body mt-0.5 line-clamp-2">{{ row.latest.body }}</p>
                  <div
                    v-if="row.count > 1"
                    class="text-xs leading-4 font-semibold text-tui-accent mt-1.5"
                  >
                    {{ expandedTopic === row.topic ? 'Hide' : `View all ${row.count}` }}
                  </div>
                </div>
                <div class="shrink-0 flex flex-col items-end gap-1 pt-0.5">
                  <span class="tui-cap whitespace-nowrap">
                    {{ formatTimeAgo(row.latest.createdAt) }}
                  </span>
                  <span v-if="row.count > 1" class="tui-chip tui-chip-accent !px-2 tabular-nums">
                    {{ row.count > 20 ? '20+' : row.count }}
                  </span>
                </div>
              </article>
            </div>

            <!-- Inline rollup expansion -->
            <ul v-if="expandedTopic === row.topic && row.count > 1" class="bg-tui-panel/60">
              <li
                v-for="n in row.all"
                :key="n.id"
                :class="[
                  'pl-[72px] pr-5 py-3 border-t border-tui-line cursor-pointer hover:bg-tui-panel transition-colors',
                  n.read && 'opacity-75',
                ]"
                @click="open(n)"
              >
                <p :class="['tui-body', !n.read && 'text-tui-ink']">{{ n.body }}</p>
                <span class="tui-cap block mt-1">{{ formatTimeAgo(n.createdAt) }}</span>
              </li>
            </ul>
          </li>
        </ul>
      </template>
    </section>

    <!-- Append skeleton while the next page streams in -->
    <div v-if="fetching && items.length" class="px-5 py-4 flex gap-3">
      <div class="tui-skeleton w-10 h-10 rounded-xl" />
      <div class="flex-1 space-y-2">
        <div class="tui-skeleton h-3 w-2/3" />
        <div class="tui-skeleton h-3 w-1/2" />
      </div>
    </div>
    <div ref="sentinel" class="h-px" />
  </template>
</template>
