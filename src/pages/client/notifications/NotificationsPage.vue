<script setup lang="ts">
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import BackButton from '@/components/layout/BackButton.vue';
import AppSkeleton from '@/components/ui/AppSkeleton.vue';
import { notificationsApi } from '@/services/api/notifications';
import { usePagination, useRequest } from '@/services/alova';
import { useInfiniteScroll } from '@/composables/useInfiniteScroll';
import { formatTimeAgo } from '@/utils/format';
import { useAuthStore } from '@/stores/auth';
import { useUiStore } from '@/stores/ui';
import type { Notification } from '@/types/domain';

const router = useRouter();
const auth = useAuthStore();
const ui = useUiStore();

// Primary feed (infinite scroll). `grouped` partitions the accumulated `items`.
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

const canLoadMore = computed(() => !isLastPage.value && !fetching.value);
const { sentinel } = useInfiniteScroll(() => {
  page.value += 1;
}, canLoadMore);

const {
  send: doMarkRead,
  onSuccess: onMarkReadSuccess,
  onError: onMarkReadError,
} = useRequest((id: string) => notificationsApi.markRead(id), { immediate: false });
const {
  send: doMarkAll,
  onSuccess: onMarkAllSuccess,
  onError: onMarkAllError,
} = useRequest(() => notificationsApi.markAllRead(), { immediate: false });

onMarkAllSuccess(() => reload());
onMarkAllError(() => ui.toast('Could not mark all as read', 'error'));

// `args` carries the params passed to `send()`; the 2nd arg flags whether the
// handler already navigated. Only refresh the in-place feed when we stayed.
onMarkReadSuccess(({ args }) => {
  const navigated = args[1];
  if (!navigated) reload();
});
onMarkReadError(() => ui.toast('Could not mark that notification as read', 'error'));

function open(n: Notification) {
  // Navigation must happen regardless of whether the mark-read mutation
  // resolves, and it keys off `n.href` (not the result), so it stays in the
  // handler. The "no href -> reload()" refresh moves into the mark-read hook's
  // onSuccess, which keys off the `navigated` flag we forward through `send`.
  const navigated = !!n.href;
  void doMarkRead(n.id, navigated);
  if (navigated) void router.push(n.href!);
}

function markAll() {
  void doMarkAll();
}

// Unread count — drives the brush button's enabled state.
const unreadCount = computed(() => items.value.filter((n) => !n.read).length);

// Notifications grouped by *related category*, not by unread/read. The
// unread state still surfaces per-row via the bold title + coral dot.
// Groups are sorted by their newest item so whichever category has the
// freshest activity bubbles to the top.
//
// Bucket mapping:
//   - Orders        ← `order`, `milestone` (milestones ARE order stages)
//   - Bids          ← `bid`
//   - Requests      ← `request`
//   - Messages      ← `message`
//   - Announcements ← `system`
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

const groups = computed(() => {
  const buckets = new Map<CategoryKey, Notification[]>();
  for (const n of items.value) {
    const key = categoryOf(n);
    const bucket = buckets.get(key) ?? [];
    bucket.push(n);
    buckets.set(key, bucket);
  }
  const sortedGroups: { key: CategoryKey; label: string; items: Notification[] }[] = [];
  for (const [key, list] of buckets) {
    sortedGroups.push({
      key,
      label: CATEGORY_LABEL[key],
      items: [...list].sort(
        (a, b) => +new Date(b.createdAt) - +new Date(a.createdAt),
      ),
    });
  }
  // Surface the group whose newest item is newest overall first.
  sortedGroups.sort(
    (a, b) =>
      +new Date(b.items[0]!.createdAt) - +new Date(a.items[0]!.createdAt),
  );
  return sortedGroups;
});

const toneClass: Record<NonNullable<Notification['iconTone']>, string> = {
  gold: 'bg-gold-light text-gold-dark',
  teal: 'bg-teal-light text-teal',
  coral: 'bg-coral-light text-coral',
  navy: 'bg-navy-1 text-gold',
};

const iconFor = (kind: Notification['kind']): string => {
  switch (kind) {
    case 'milestone':
    case 'order':
      return 'box';
    case 'bid':
      return 'gavel';
    case 'request':
      return 'inbox';
    case 'message':
      return 'msg';
    case 'system':
    default:
      return 'info';
  }
};
</script>

<template>
  <!-- Header. Sticky, flat — no bottom border. The grey body shows
       through any scroll, the white header reads as a distinct layer. -->
  <section
    class="sticky top-0 z-50 bg-white/95 backdrop-blur-md px-5 pt-3.5 pb-3 flex items-center justify-between"
  >
    <BackButton :fallback="auth.dashboardPath()" />
    <h1 class="text-base font-bold text-ink-1">Notifications</h1>
    <!-- Mark-all-read action — paint-brush icon ("sweep clean"). -->
    <button
      type="button"
      class="w-9 h-9 rounded-full grid place-items-center transition-colors text-ink-2 hover:text-navy-1 hover:bg-warm disabled:opacity-30 disabled:cursor-not-allowed"
      :disabled="!unreadCount"
      aria-label="Mark all as read"
      title="Mark all as read"
      @click="markAll"
    >
      <svg
        viewBox="0 0 24 24"
        class="w-5 h-5"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path
          d="M18.37 2.63 21 5.26a1 1 0 0 1 0 1.42L13.4 14.3a.5.5 0 0 1-.71 0L9.7 11.31a.5.5 0 0 1 0-.71L17.31 3a1 1 0 0 1 1.06-.37Z"
        />
        <path d="m9 11-3.5 3.5a2.12 2.12 0 0 0 3 3L12 14" />
        <path d="M9 14c-2 1-3 2.5-3 4 0 1.33 1 2 2 2 2 0 4-3 4-5" />
      </svg>
    </button>
  </section>

  <!-- Skeleton placeholders during initial fetch. Same row shape as a
       real notification so the page doesn't reflow when data lands. -->
  <section v-if="loading && !items.length" class="page-section">
    <ul class="divide-y divide-line">
      <li v-for="i in 5" :key="`sk-${i}`" class="px-5 py-3.5">
        <div class="flex gap-3">
          <AppSkeleton w="w-10" h="h-10" rounded="lg" />
          <div class="flex-1 min-w-0">
            <AppSkeleton w="w-2/3" h="h-3.5" />
            <AppSkeleton w="w-5/6" h="h-3" class="mt-1.5" />
            <AppSkeleton w="w-16" h="h-2.5" class="mt-2" />
          </div>
        </div>
      </li>
    </ul>
  </section>

  <!-- Empty state -->
  <div
    v-else-if="!items.length"
    class="text-center text-ink-3 text-sm py-12 px-6"
  >
    No notifications yet. We'll let you know when there's news on your orders, bids, or posts.
  </div>

  <!-- List. Single white container. Notifications are grouped strictly
       by related category (Orders / Bids / Requests / Messages /
       Announcements), not by unread/read — the per-row dot + bold title
       already convey unread state. Inside each group, rows are flat and
       separated by a hairline that fades at both edges. -->
  <template v-else>
    <section class="page-section">
      <template v-for="g in groups" :key="g.key">
        <div
          class="text-[10px] font-bold text-ink-3 tracking-wider px-5 pt-4 pb-1"
        >
          {{ g.label }}
        </div>
        <ul class="fade-divide-y">
          <li
            v-for="n in g.items"
            :key="n.id"
            :class="[
              'px-5 py-3.5 cursor-pointer hover:bg-warm/40 transition-colors',
              n.read ? 'opacity-80' : '',
            ]"
            @click="open(n)"
          >
            <article class="flex gap-3">
              <span
                :class="[
                  'w-10 h-10 rounded-[14px] grid place-items-center flex-shrink-0',
                  toneClass[n.iconTone ?? 'navy'],
                ]"
              >
                <NotifIcon :kind="iconFor(n.kind)" />
              </span>
              <div class="flex-1 min-w-0">
                <div
                  :class="[
                    'text-sm text-ink-1',
                    n.read ? 'font-semibold' : 'font-bold',
                  ]"
                >
                  {{ n.title }}
                </div>
                <p
                  :class="[
                    'text-[12px] leading-relaxed mt-0.5',
                    n.read ? 'text-ink-3' : 'text-ink-2',
                  ]"
                >
                  {{ n.body }}
                </p>
                <div class="text-[10px] text-ink-3 mt-1.5">
                  {{ formatTimeAgo(n.createdAt) }}
                </div>
              </div>
              <!-- Unread indicator: small coral dot, only on unread rows. -->
              <span
                v-if="!n.read"
                class="w-2 h-2 rounded-full bg-coral flex-shrink-0 mt-1.5"
              />
            </article>
          </li>
        </ul>
      </template>
    </section>

    <div v-if="fetching && items.length" class="py-4 text-center text-xs text-ink-3">
      Loading more…
    </div>
    <div ref="sentinel" class="h-px" />
  </template>
</template>

<script lang="ts">
import { defineComponent, h } from 'vue';

export const NotifIcon = defineComponent({
  name: 'NotifIcon',
  props: { kind: { type: String, required: true } },
  setup(props) {
    return () => {
      const common = {
        viewBox: '0 0 24 24',
        class: 'w-5 h-5 fill-none stroke-current',
        'stroke-width': '2',
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round',
      };
      switch (props.kind) {
        case 'gavel':
          return h('svg', common, [
            h('path', {
              d: 'M14 1L21 8M3 21L10 14M14 8L17 11M17 8L20 11M11 11L8 14M8 11L11 14',
            }),
          ]);
        case 'inbox':
          return h('svg', common, [
            h('polyline', { points: '22 12 16 12 14 15 10 15 8 12 2 12' }),
            h('path', {
              d: 'M5.45 5.11L2 12v6a2 2 0 002 2h16a2 2 0 002-2v-6l-3.45-6.89A2 2 0 0016.76 4H7.24a2 2 0 00-1.79 1.11z',
            }),
          ]);
        case 'msg':
          return h('svg', common, [
            h('path', { d: 'M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z' }),
          ]);
        case 'box':
          return h('svg', common, [
            h('rect', { x: '3', y: '3', width: '18', height: '18', rx: '2' }),
            h('path', { d: 'M3 9h18M9 21V9' }),
          ]);
        case 'info':
        default:
          return h('svg', common, [
            h('circle', { cx: '12', cy: '12', r: '10' }),
            h('line', { x1: '12', y1: '16', x2: '12', y2: '12' }),
            h('line', { x1: '12', y1: '8', x2: '12.01', y2: '8' }),
          ]);
      }
    };
  },
});
</script>
