<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { storeToRefs } from 'pinia';
import AppSkeleton from '@/components/ui/AppSkeleton.vue';
import PullToRefresh from '@/components/ui/PullToRefresh.vue';
import { notificationsApi } from '@/services/api/notifications';
import { usePagination, useRequest } from '@/services/alova';
import { useInfiniteScroll } from '@/composables/useInfiniteScroll';
import { resolveActivityHref } from '@/utils/activity-href';
import { formatTimeAgo } from '@/utils/format';
import { useBodyScrollLock } from '@/composables/useBodyScrollLock';
import { useUiStore } from '@/stores/ui';
import { useAuthStore } from '@/stores/auth';
import type { Notification } from '@/types/domain';
import { defineComponent, h } from 'vue';
import { useBackDismiss } from '@/composables/useBackDismiss';

const router = useRouter();
const ui = useUiStore();
const auth = useAuthStore();
const { notificationsOpen, notificationGroupOpen: groupPanelOpen } = storeToRefs(ui);
const scrollBodyEl = ref<HTMLDivElement | null>(null);

// Same paginator the route-page version uses. Lives at the app root so
// list state survives drawer open/close; only `reload()` re-fetches. The drawer
// is always mounted (even on public/auth pages), so the initial fetch is gated
// on auth, otherwise it would hit /notifications and 401 while logged out.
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
    immediate: auth.isAuthenticated,
  },
);

// Load (or refresh) once the user is authenticated, covers logging in after the
// drawer has already mounted on a public page.
watch(
  () => auth.isAuthenticated,
  (authed) => {
    if (authed) reload();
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

onMarkReadSuccess(({ args }) => {
  const navigated = args[1];
  if (!navigated) reload();
});
onMarkReadError(() => ui.toast('Could not mark that notification as read', 'error'));

// ── Profile scoping ──────────────────────────────────────────────────────
// The backend stores ONE notification stream per authenticated user, so
// the raw list mixes every linked profile's notifications (client bids
// next to tailor requests) and the server's read-all wipes ACROSS
// profiles, clearing as the tailor used to clear the client's too.
// Until the backend scopes the stream (BACKEND_TODO §8.v), the drawer
// scopes CLIENT-SIDE: only the active role's notifications render, and
// "mark all read" loops the visible ids instead of calling read-all.
const visible = computed(() =>
  items.value.filter((n) => !auth.role || n.recipientRole === auth.role),
);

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

function open(n: Notification) {
  const href = resolveActivityHref(n.href, n.recipientRole ?? auth.role);
  void doMarkRead(n.id, !!href);
  if (href) {
    ui.closeNotifications();
    void router.push(href);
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

// A row is either a single notification or a rollup of N same-kind/
// same-title notifications. Floods of repeat alerts (e.g. "Sign-in
// detected") collapse into one rollup so the surface stays scannable;
// tapping a rollup navigates to the full-list group page.
interface DrawerRow {
  topic: string;
  latest: Notification;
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
  const sortedGroups: { key: CategoryKey; label: string; rows: DrawerRow[] }[] = [];
  for (const [key, list] of buckets) {
    // Sub-group by kind + exact title. Same-title repeats are the flood
    // pattern; different titles within the same kind stay separate rows.
    const subBuckets = new Map<string, Notification[]>();
    for (const n of list) {
      const k = `${n.kind}::${n.title}`;
      const arr = subBuckets.get(k) ?? [];
      arr.push(n);
      subBuckets.set(k, arr);
    }
    const rows: DrawerRow[] = [];
    for (const [topic, arr] of subBuckets) {
      const sorted = [...arr].sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
      rows.push({
        topic,
        latest: sorted[0]!,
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

function openRow(row: DrawerRow) {
  if (row.count > 1) {
    // Rollup → go to the group's full-list page. Keep the drawer OPEN
    // in the background so the group page slides in from the right like
    // the next page in a book; tapping back on the group page slides it
    // off to reveal the drawer again. NotificationGroupPage is teleported
    // to body and stacks above the drawer.
    if (auth.role === 'tailor' || auth.role === 'seller') {
      // The group page is a client route; these roles have their own full list.
      ui.closeNotifications();
      void router.push(`/${auth.role}/notifications`);
      return;
    }
    void router.push(`/client/notifications/group/${encodeURIComponent(row.topic)}`);
    return;
  }
  open(row.latest);
}

// Tone names come from the API payload (unchanged); the paint maps to the
// itta system: gold→accent, teal→ok, coral→err, navy→ink.
const toneClass: Record<NonNullable<Notification['iconTone']>, string> = {
  gold: 'bg-cui-accent/10 text-cui-accent-deep',
  teal: 'bg-cui-ok/10 text-cui-ok',
  coral: 'bg-cui-err/10 text-cui-err',
  navy: 'bg-cui-ink text-white',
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

// Freeze the page behind the drawer while it's open (full body lock -
// see useBodyScrollLock for why overflow:hidden alone isn't enough).
useBodyScrollLock(notificationsOpen);

// Refresh when the drawer opens so the list reflects new arrivals since
// last open. usePagination's initial fetch runs once at mount.
watch(notificationsOpen, (next) => {
  if (next) reload();
});

function close() {
  ui.closeNotifications();
}

useBackDismiss(notificationsOpen, close);

const NotifIcon = defineComponent({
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

<template>
  <!-- Drawer. Slides from the right and fills the whole viewport so it
       reads as a full-page surface. The global BottomNav hides itself
       while either drawer is open (see BottomNav.vue), so the drawer can
       safely cover the bottom of the page. -->
  <Transition name="notif-drawer">
    <aside
      v-if="notificationsOpen"
      class="fixed inset-0 z-[90] bg-cui-panel"
      role="dialog"
      aria-label="Notifications"
    >
      <!-- Inner stage: gets pushed left while the group panel is open
           on top, mirroring the .app-stage push that runs underneath the
           drawer itself. The aside's own slide animation runs on the
           outer element; this transform is independent. -->
      <div :class="['drawer-stage absolute inset-0 flex flex-col', groupPanelOpen && 'is-pushed']">
        <!-- Header. Sticky inside the drawer, same mark-all affordance as
           the route page. Back arrow on the left. -->
        <header
          class="bg-white/95 backdrop-blur-md px-5 pt-3.5 pb-3 flex items-center justify-between shrink-0"
          style="padding-top: max(0.875rem, env(safe-area-inset-top))"
        >
          <button
            type="button"
            class="w-9 h-9 grid place-items-center text-cui-body hover:text-cui-ink transition-colors"
            aria-label="Back"
            @click="close"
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
              <polyline points="15 18 9 12 15 6" />
            </svg>
          </button>
          <h1 class="text-base font-bold text-cui-ink">Notifications</h1>
          <button
            type="button"
            class="w-9 h-9 rounded-full grid place-items-center transition-colors text-cui-body hover:text-cui-ink hover:bg-cui-panel disabled:opacity-30 disabled:cursor-not-allowed"
            :disabled="!unreadCount"
            aria-label="Mark all as read"
            title="Mark all as read"
            @click="markAll"
          >
            <!-- Double-check glyph: universal "all read" symbol, same shape
               used by WhatsApp / iMessage read receipts. Reads cleaner
               than the previous paint-brush at this size. -->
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
              <polyline points="2 12 7 17 14 8" />
              <polyline points="10 17 15 17 22 8" />
            </svg>
          </button>
        </header>

        <!-- Body. Scroll-y; everything below the sticky header. Pull-to-
           refresh wraps the scroll region so a drag-down at the top
           triggers reload() with the same spinner the home page uses.
           PullToRefresh checks `scrollBodyEl.scrollTop` so the gesture
           only arms when the drawer body itself is scrolled to the top,
           not whenever the window happens to be at 0 (window always is
          , the drawer is fixed and locks page scroll). -->
        <div ref="scrollBodyEl" class="flex-1 min-h-0 overflow-y-auto overscroll-contain">
          <PullToRefresh :on-refresh="reload" :scroll-el="scrollBodyEl">
            <section v-if="loading && !items.length" class="page-section">
              <ul class="divide-y divide-cui-line">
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

            <div v-else-if="!visible.length" class="text-center text-cui-mute text-sm py-12 px-6">
              No notifications yet. We'll let you know when there's news on your orders, bids, or
              posts.
            </div>

            <template v-else>
              <section class="page-section">
                <template v-for="g in groups" :key="g.key">
                  <div class="text-xs font-medium text-cui-mute tracking-wider px-5 pt-4 pb-1">
                    {{ g.label }}
                  </div>
                  <ul class="fade-divide-y">
                    <li
                      v-for="row in g.rows"
                      :key="row.topic"
                      :class="[
                        'px-5 py-3.5 cursor-pointer hover:bg-cui-panel transition-colors',
                        row.unreadCount === 0 ? 'opacity-80' : '',
                      ]"
                      @click="openRow(row)"
                    >
                      <article class="flex gap-3">
                        <span
                          :class="[
                            'w-10 h-10 rounded-[14px] grid place-items-center flex-shrink-0 relative',
                            toneClass[row.latest.iconTone ?? 'navy'],
                          ]"
                        >
                          <NotifIcon :kind="iconFor(row.latest.kind)" />
                          <!-- Unread marker rides the icon's top-right
                             corner so the right column is reserved for
                             the date + count chip stack. -->
                          <span
                            v-if="row.unreadCount > 0"
                            class="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-cui-err border border-white"
                          />
                        </span>
                        <div class="flex-1 min-w-0">
                          <span
                            :class="[
                              'block text-sm text-cui-ink truncate',
                              row.unreadCount > 0 ? 'font-bold' : 'font-semibold',
                            ]"
                          >
                            {{ row.latest.title }}
                          </span>
                          <p
                            :class="[
                              'text-xs leading-relaxed mt-0.5 line-clamp-2',
                              row.unreadCount > 0 ? 'text-cui-body' : 'text-cui-mute',
                            ]"
                          >
                            {{ row.latest.body }}
                          </p>
                          <div v-if="row.count > 1" class="text-xs text-cui-mute mt-1.5">
                            View all {{ row.count }} ›
                          </div>
                        </div>
                        <!-- Right gutter: timestamp above, count chip
                           below. Both right-aligned vertically. -->
                        <div class="shrink-0 flex flex-col items-end gap-1 pt-0.5">
                          <span class="text-xs text-cui-mute whitespace-nowrap">
                            {{ formatTimeAgo(row.latest.createdAt) }}
                          </span>
                          <span
                            v-if="row.count > 1"
                            class="text-xs font-medium text-white bg-cui-err rounded-full px-1.5 leading-4 min-w-5 text-center tabular-nums"
                          >
                            {{ row.count > 20 ? '20+' : row.count }}
                          </span>
                        </div>
                      </article>
                    </li>
                  </ul>
                </template>
              </section>

              <div v-if="fetching && items.length" class="py-4 text-center text-xs text-cui-mute">
                Loading more…
              </div>
              <div ref="sentinel" class="h-px" />
            </template>
          </PullToRefresh>
        </div>
      </div>
    </aside>
  </Transition>
</template>

<style scoped>
.notif-drawer-enter-active,
.notif-drawer-leave-active {
  transition: transform 280ms cubic-bezier(0.2, 0.8, 0.2, 1);
}
.notif-drawer-enter-from,
.notif-drawer-leave-to {
  transform: translateX(100%);
}

/* Push the drawer's inner content leftwards while the nested group
   panel is rendered on top. Curve + duration mirror the group panel's
   own slide so the two animations stay perfectly in lockstep. */
.drawer-stage {
  transition: transform 280ms ease-out;
  will-change: transform;
}
.drawer-stage.is-pushed {
  transform: translateX(-32px);
}
</style>
