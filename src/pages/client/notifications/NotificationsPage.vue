<script setup lang="ts">
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import BackButton from '@/components/layout/BackButton.vue';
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

const grouped = computed(() => {
  const unread = items.value.filter((n) => !n.read);
  const read = items.value.filter((n) => n.read);
  return { unread, read };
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
  <!-- Header -->
  <section
    class="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-line px-5 pt-3.5 pb-3 flex items-center justify-between"
  >
    <BackButton :fallback="auth.dashboardPath()" />
    <h1 class="text-base font-bold text-ink-1">Notifications</h1>
    <button
      type="button"
      class="text-xs font-bold text-navy-4 hover:text-navy-1 disabled:opacity-40 disabled:cursor-not-allowed"
      :disabled="!grouped.unread.length"
      @click="markAll"
    >
      Mark all read
    </button>
  </section>

  <!-- Loading / empty -->
  <div v-if="loading" class="text-center text-ink-3 text-sm py-12">Loading…</div>
  <div v-else-if="!items.length" class="text-center text-ink-3 text-sm py-12 px-6">
    No notifications yet. We'll let you know when there's news on your orders, bids, or posts.
  </div>

  <!-- List -->
  <template v-else>
    <div v-if="grouped.unread.length" class="px-5 pt-4">
      <div class="text-[10px] font-bold text-ink-3 tracking-wider mb-2">UNREAD</div>
      <ul class="grid gap-2">
        <li
          v-for="n in grouped.unread"
          :key="n.id"
          class="bg-white border-[1.5px] border-gold rounded-card p-3.5 cursor-pointer hover:bg-gold-light/30 transition-colors"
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
              <div class="text-sm font-bold text-ink-1">{{ n.title }}</div>
              <p class="text-[12px] text-ink-2 leading-relaxed mt-0.5">{{ n.body }}</p>
              <div class="text-[10px] text-ink-3 mt-1.5">{{ formatTimeAgo(n.createdAt) }}</div>
            </div>
            <span class="w-2 h-2 rounded-full bg-coral flex-shrink-0 mt-1.5" />
          </article>
        </li>
      </ul>
    </div>

    <div v-if="grouped.read.length" class="px-5 pt-5 pb-8">
      <div class="text-[10px] font-bold text-ink-3 tracking-wider mb-2">EARLIER</div>
      <ul class="grid gap-2">
        <li
          v-for="n in grouped.read"
          :key="n.id"
          class="bg-white border border-line rounded-card p-3.5 cursor-pointer hover:border-gold transition-colors opacity-80"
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
              <div class="text-sm font-semibold text-ink-1">{{ n.title }}</div>
              <p class="text-[12px] text-ink-3 leading-relaxed mt-0.5">{{ n.body }}</p>
              <div class="text-[10px] text-ink-3 mt-1.5">{{ formatTimeAgo(n.createdAt) }}</div>
            </div>
          </article>
        </li>
      </ul>
    </div>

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
