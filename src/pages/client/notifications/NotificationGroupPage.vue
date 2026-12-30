<script setup lang="ts">
// Full-list page for one collapsed notification group (e.g. every
// "sign-in detected" entry from the drawer's rollup row). Lives at the
// route `/client/notifications/group/:key` and renders as a teleported,
// fixed-position panel that slides in from the right, same idiom as
// NotificationsDrawer, so when the drawer is already open the page
// looks like the next page in a book sliding over it. Tapping the back
// arrow plays the leave slide and then calls router.back().
//
// Topic encoding: the drawer joins `kind` + `title` with `::` and
// URL-encodes the result. We split + filter the paginated notifications
// list to that exact pair. No dedicated backend endpoint yet, see
// BACKEND_TODO §29.zz.
import { computed, nextTick, onActivated, onBeforeUnmount, onDeactivated, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import AppSkeleton from '@/components/ui/AppSkeleton.vue';
import PullToRefresh from '@/components/ui/PullToRefresh.vue';
import { notificationsApi } from '@/services/api/notifications';
import { usePagination, useRequest } from '@/services/alova';
import { useInfiniteScroll } from '@/composables/useInfiniteScroll';
import { resolveActivityHref } from '@/utils/activity-href';
import { formatTimeAgo } from '@/utils/format';
import { useUiStore } from '@/stores/ui';
import { useAuthStore } from '@/stores/auth';
import type { Notification } from '@/types/domain';
import { defineComponent, h } from 'vue';

const route = useRoute();
const router = useRouter();
const ui = useUiStore();
const auth = useAuthStore();

// Panel visibility drives the slide animation. Start hidden so the
// enter transition plays on every activation. We use onActivated (not
// onMounted) because ClientLayout caches every visited route via
// `<KeepAlive>`, the second time the user visits the same group URL
// the component is restored from cache, onMounted does NOT fire, and
// `visible` would otherwise still be false from the previous back-press,
// leaving the panel blank.
const visible = ref(false);
const scrollBodyEl = ref<HTMLDivElement | null>(null);

async function activate() {
  document.documentElement.style.overflow = 'hidden';
  // Flip the shared flag first, the notifications drawer reads this
  // and starts its left-push transition on the SAME tick the panel
  // starts sliding in, so the two layers move together.
  ui.openNotificationGroup();
  visible.value = false;
  await nextTick();
  visible.value = true;
}

function deactivate() {
  ui.closeNotificationGroup();
  // Only release the scroll lock if no other right-slide drawer is
  // still claiming it (the notifications drawer stays open behind this
  // page and re-applies the lock in its own watch when it's the active
  // surface).
  if (!ui.notificationsOpen && !ui.searchOpen) {
    document.documentElement.style.overflow = '';
  }
}

onActivated(activate);
onDeactivated(deactivate);
onBeforeUnmount(deactivate);

// Parse the topic key from the URL. Format is `${kind}::${title}` after
// URL-decoding. If split fails (legacy/manual URL), fall back to a
// permissive filter that still renders something useful.
const topic = computed(() => {
  const raw = decodeURIComponent(String(route.params.key ?? ''));
  const sep = raw.indexOf('::');
  if (sep < 0) return { kind: '' as Notification['kind'] | '', title: raw };
  return {
    kind: raw.slice(0, sep) as Notification['kind'],
    title: raw.slice(sep + 2),
  };
});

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
    initialPageSize: 30,
  },
);

const canLoadMore = computed(() => !isLastPage.value && !fetching.value);
const { sentinel } = useInfiniteScroll(() => {
  page.value += 1;
}, canLoadMore);

// Filter the paginated stream down to this group, scoped to the ACTIVE
// role (the backend stream mixes every linked profile's notifications;
// BACKEND_TODO §8.v). Sorted newest-first to mirror the drawer.
const groupItems = computed(() => {
  const { kind, title } = topic.value;
  return items.value
    .filter(
      (n) =>
        (!auth.role || n.recipientRole === auth.role) &&
        (!kind || n.kind === kind) &&
        n.title === title,
    )
    .sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
});

const unreadCount = computed(() => groupItems.value.filter((n) => !n.read).length);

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

function openItem(n: Notification) {
  const href = resolveActivityHref(n.href, n.recipientRole ?? auth.role);
  void doMarkRead(n.id, !!href);
  if (href) {
    // Follow the link, but slide this page out first so the transition
    // matches the drawer's idiom.
    void back(href);
  }
}

async function markGroupRead() {
  const unread = groupItems.value.filter((n) => !n.read);
  if (!unread.length) return;
  await Promise.all(unread.map((n) => doMarkRead(n.id, false)));
}

// Back / forward navigation. Setting `visible = false` plays the leave
// slide; after it completes we navigate. If a `nextPath` is supplied we
// router.push there (used when a notification's href is tapped);
// otherwise we router.back() to whatever surface opened this page.
async function back(nextPath?: string) {
  if (!visible.value) return;
  // Flip both flags on the SAME tick so the panel slides out and the
  // drawer beneath pushes back simultaneously. Without `ui.close…`
  // here, the drawer waited until router.back() ran (~280ms later) and
  // the two animations played out of sync.
  visible.value = false;
  ui.closeNotificationGroup();
  // Match the panel's CSS transition duration before routing so the
  // user sees the full leave animation.
  await new Promise((r) => setTimeout(r, 280));
  if (nextPath) {
    await router.push(nextPath);
  } else {
    router.back();
  }
}

// Tone names come from the API payload; paint maps to the itta system
// (same mapping as NotificationsDrawer): gold→accent, teal→ok, coral→err,
// navy→ink.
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
  <Teleport to="body">
    <Transition name="group-panel" appear>
      <aside
        v-if="visible"
        class="fixed inset-0 z-[95] bg-[#f5f5f7] flex flex-col"
        role="dialog"
        aria-label="Notification group"
      >
        <header
          class="bg-white/95 backdrop-blur-md px-5 pt-3.5 pb-3 flex items-center justify-between shrink-0"
          style="padding-top: max(0.875rem, env(safe-area-inset-top))"
        >
          <button
            type="button"
            class="w-9 h-9 grid place-items-center text-cui-body hover:text-cui-ink transition-colors"
            aria-label="Back"
            @click="back()"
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
          <h1 class="text-base font-bold text-cui-ink truncate max-w-[55%]">
            {{ topic.title }}
          </h1>
          <button
            type="button"
            class="w-9 h-9 rounded-full grid place-items-center transition-colors text-cui-body hover:text-cui-ink hover:bg-cui-panel disabled:opacity-30 disabled:cursor-not-allowed"
            :disabled="!unreadCount"
            aria-label="Mark group as read"
            title="Mark all in this group as read"
            @click="markGroupRead"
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
              <polyline points="2 12 7 17 14 8" />
              <polyline points="10 17 15 17 22 8" />
            </svg>
          </button>
        </header>

        <div ref="scrollBodyEl" class="flex-1 min-h-0 overflow-y-auto">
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

            <div
              v-else-if="!groupItems.length"
              class="text-center text-cui-mute text-sm py-12 px-6"
            >
              Nothing in this group anymore. It may have aged out of your feed.
            </div>

            <section v-else class="page-section">
              <ul class="fade-divide-y">
                <li
                  v-for="n in groupItems"
                  :key="n.id"
                  :class="[
                    'px-5 py-3.5 cursor-pointer hover:bg-cui-panel transition-colors',
                    n.read ? 'opacity-80' : '',
                  ]"
                  @click="openItem(n)"
                >
                  <article class="flex gap-3">
                    <span
                      :class="[
                        'w-10 h-10 rounded-[14px] grid place-items-center flex-shrink-0 relative',
                        toneClass[n.iconTone ?? 'navy'],
                      ]"
                    >
                      <NotifIcon :kind="iconFor(n.kind)" />
                      <span
                        v-if="!n.read"
                        class="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-cui-err border border-white"
                      />
                    </span>
                    <div class="flex-1 min-w-0">
                      <p
                        :class="[
                          'text-xs leading-relaxed',
                          n.read ? 'text-cui-mute' : 'text-cui-body font-semibold',
                        ]"
                      >
                        {{ n.body }}
                      </p>
                    </div>
                    <span
                      class="shrink-0 text-[10px] leading-4 text-cui-mute whitespace-nowrap pt-0.5"
                    >
                      {{ formatTimeAgo(n.createdAt) }}
                    </span>
                  </article>
                </li>
              </ul>
            </section>

            <div v-if="fetching && items.length" class="py-4 text-center text-xs text-cui-mute">
              Loading more…
            </div>
            <div ref="sentinel" class="h-px" />
          </PullToRefresh>
        </div>
      </aside>
    </Transition>
  </Teleport>
</template>

<style scoped>
.group-panel-enter-active,
.group-panel-leave-active {
  transition: transform 280ms ease-out;
}
.group-panel-enter-from,
.group-panel-leave-to {
  transform: translateX(100%);
}
</style>
