<script setup lang="ts">
import { computed, ref } from 'vue';
import { RouterLink, useRoute, useRouter } from 'vue-router';
import BackButton from '@/components/layout/BackButton.vue';
import SewPostDetailSkeleton from '@/components/skeletons/SewPostDetailSkeleton.vue';
import AppAvatar from '@/components/ui/AppAvatar.vue';
import FashionIdChip from '@/components/ui/FashionIdChip.vue';
import HardStopPickerSheet from '@/components/domain/HardStopPickerSheet.vue';
import ConfirmSheet from '@/components/ui/ConfirmSheet.vue';
import DemoVisualPlaceholder from '@/components/domain/DemoVisualPlaceholder.vue';
import SewPostActionsSheet, {
  type SewPostAction,
  type SewPostActionsState,
} from '@/components/domain/SewPostActionsSheet.vue';
import { useSewOrderPayment } from '@/composables/useSewOrderPayment';
import { useRequest } from '@/services/alova';
import { usePageRefresh } from '@/composables/usePageRefresh';
import { sewPostsApi } from '@/services/api/sew-posts';
import { designsApi } from '@/services/api/designs';
import { bidsApi } from '@/services/api/bids';
import HomeDesignsRail from '@/components/domain/HomeDesignsRail.vue';
import AppEmptyState from '@/components/ui/AppEmptyState.vue';
import NotFoundState from '@/components/ui/NotFoundState.vue';
import { addDays } from '@/utils/deadline';
import type { PostVisual } from '@/types/domain';
import { useAuthStore } from '@/stores/auth';
import { useUiStore } from '@/stores/ui';
import { useWishlistStore } from '@/stores/wishlist';
import { buildDemoVisuals, parseDemoCount, stripDemoTags } from '@/utils/demo-visuals';
import { useGamificationTracker } from '@/composables/useGamificationTracker';
import { useLiveRefresh } from '@/composables/useLiveRefresh';
import { formatBudgetRange, formatNaira, formatTimeAgo } from '@/utils/format';
import type { Bid } from '@/types/domain';
import { toastUserError } from '@/utils/user-error';

function resolveDest(v: PostVisual): string {
  // Tagged-style tap-throughs. Until the Fashion-ID resolver page lands,
  // route fabrics to the marketplace and designs to a search query.
  if (v.kind === 'fabric' && v.fashionId) return `/marketplace?tag=${v.fashionId}`;
  if (v.kind === 'design' && v.fashionId) return `/search?q=${v.fashionId}`;
  return '#';
}

const router = useRouter();
const route = useRoute();
const auth = useAuthStore();
const ui = useUiStore();
const wishlist = useWishlistStore();
const { track } = useGamificationTracker();

const {
  data: post,
  loading,
  send: reloadPost,
} = useRequest(() => sewPostsApi.detail(route.params.id as string), {
  immediate: true,
});

const { data: bids, send: reloadBids } = useRequest(
  () => bidsApi.listForPost(route.params.id as string),
  { immediate: true, initialData: [] as Bid[] },
);

// Bids arrive from tailors while the client stares at this page, without
// websockets the page has to refresh itself. Activation/focus refresh for
// everyone (KeepAlive re-entry showed stale bids forever); a gentle poll
// only for the owner actively watching their own request.
useLiveRefresh(() => Promise.all([reloadBids(), reloadPost()]), {
  intervalMs: 20_000,
  pollWhen: () => isOwner.value,
});

// ── Related requests rail ─────────────────────────────────────────
// Pulls a handful of other open sew requests to surface as a "people
// also asked for" rail under the body. No "related" endpoint yet on
// the backend, so we just take the first page of open posts and filter
// out the current one in-memory. Capped to 5 for the rail. When a
// proper `/sew-posts/:id/related` endpoint lands this swaps to that.
const { data: relatedRequestsRes, loading: loadingRelated } = useRequest(
  () => sewPostsApi.list({ perPage: 8 }),
  { immediate: true },
);
const relatedRequests = computed(() => {
  const all = relatedRequestsRes.value?.data ?? [];
  return all.filter((p) => p.id !== route.params.id).slice(0, 5);
});

// ── More to love (trending designs) ──────────────────────────────
const { data: trendingDesigns, loading: loadingTrending } = useRequest(
  () => designsApi.trending(),
  { immediate: true },
);
const moreToLove = computed(() => trendingDesigns.value ?? []);

// Owner check has to accept either id shape: backend stamps `clientId` from
// the JWT (Person-level `authUser.id`) on real accounts, but earlier demo
// paths echoed the profile id back (`user.id`). Comparing against both keeps
// the owner-only UI (delete button, bid management) visible in either case.
const isOwner = computed(() => {
  const cid = post.value?.clientId;
  if (!cid) return false;
  return cid === auth.authUser?.id || cid === auth.user?.id;
});
// Server visuals ∪ demo placeholders derived from the post's `__demo:N` tag
// (backend uploads are broken; demo entries are dropped once real uploads land).
const visuals = computed(() => [
  ...(post.value?.visuals ?? []),
  ...buildDemoVisuals(parseDemoCount(post.value?.tags)),
]);
const displayTags = computed(() => stripDemoTags(post.value?.tags));

const budgetLabel = computed(() => {
  if (!post.value) return '';
  return post.value.budget.kind === 'open'
    ? 'Open bid, tailors propose price'
    : formatBudgetRange(post.value.budget.amount, undefined);
});

const sortedBids = computed(() =>
  [...bids.value].sort((a, b) => {
    const sa = a.status === 'shortlisted' ? 0 : 1;
    const sb = b.status === 'shortlisted' ? 0 : 1;
    if (sa !== sb) return sa - sb;
    return a.amount - b.amount;
  }),
);

const isFollowing = computed(() => (post.value ? wishlist.hasClient(post.value.clientId) : false));

function toggleFollow() {
  if (!post.value) return;
  const wasFollowing = isFollowing.value;
  wishlist.toggleClient(post.value.clientId);
  ui.toast(
    wasFollowing ? `Unfollowed ${post.value.clientName}` : `Following ${post.value.clientName}`,
    'success',
  );
}

const {
  send: sendShortlist,
  onSuccess: onShortlistSuccess,
  onError: onShortlistError,
} = useRequest((id: string) => bidsApi.shortlist(id), { immediate: false });

onShortlistSuccess(({ data: updated }) => {
  bids.value = bids.value.map((b) => (b.id === updated.id ? updated : b));
  ui.toast(`Shortlisted ${updated.providerName}`, 'success');
});
onShortlistError(() => ui.toast('Could not shortlist that bid', 'error'));

function shortlist(id: string) {
  void sendShortlist(id);
}
// Bid acceptance is gated on the Client picking a hard-stop date.
const pendingBid = ref<Bid | null>(null);
const showHardStop = ref(false);
const pendingPromisedDate = computed(() =>
  pendingBid.value
    ? addDays(new Date().toISOString(), pendingBid.value.estimatedDays)
    : new Date().toISOString(),
);

function startAccept(bid: Bid) {
  pendingBid.value = bid;
  showHardStop.value = true;
}

const { pay: payOrder } = useSewOrderPayment();

const {
  send: sendAccept,
  onSuccess: onAcceptSuccess,
  onError: onAcceptError,
} = useRequest((bidId: string, hardStopDate: string) => bidsApi.accept(bidId, { hardStopDate }), {
  immediate: false,
});

onAcceptSuccess(({ data: result }) => {
  pendingBid.value = null;
  // Always reflect the acceptance, whether or not the server handed back
  // the order. Bailing out early here left the primary conversion action
  // looking like it did nothing (stale bid list, no toast, no navigation)
  // and invited a second tap.
  void reloadBids();
  void reloadPost();
  if (!result.order) {
    // Accepted server-side, but the order isn't in the response. Say so
    // honestly and send them to the list where it will appear, rather
    // than pretending nothing happened.
    ui.toast(`Accepted ${result.bid.providerName}. Setting up your order…`, 'success');
    void router.push('/orders');
    return;
  }
  track('order-placed', {
    forRole: 'client',
    key: `order-placed-${result.order.id}`,
  });
  // The order starts once paid, so checkout opens straight away. Paid or
  // not, the client lands on the order, which keeps a Pay button until then.
  const orderPath = `/client/orders/${result.order.id}`;

  ui.toast(`Accepted ${result.bid.providerName}. Pay to start your order.`, 'success');
  void payOrder(result.order.id, {
    onSettled: () => router.push(orderPath),
    onAbort: () => router.push(orderPath),
  });
});
onAcceptError(() => ui.toast('Could not accept the bid', 'error'));

// Owner-only delete. The endpoint 403s if the caller isn't the post's client
// and 409 if there are accepted bids / active orders (BACKEND_TODO §8.i).
// On success, route back to the My-requests list rather than leaving the user
// on a 404 page.
const {
  send: sendReopen,
  onSuccess: onReopenSuccess,
  onError: onReopenError,
} = useRequest((id: string) => sewPostsApi.reopen(id), { immediate: false });

onReopenSuccess(() => {
  ui.toast('Request reopened, tailors can bid again.', 'success');
  void reloadPost();
  void reloadBids();
});
onReopenError(({ error }) =>
  toastUserError(ui, error, 'Could not reopen the request.', 'post:reopen'),
);

const {
  loading: deleting,
  send: sendDelete,
  onSuccess: onDeleteSuccess,
  onError: onDeleteError,
} = useRequest((id: string) => sewPostsApi.delete(id), { immediate: false });

// In-app confirmation sheet replaces the old browser-native confirm(). The
// `showDeleteConfirm` flag drives the ConfirmSheet at the bottom of the
// template; `confirmDelete()` is what actually fires the API call.
const showDeleteConfirm = ref(false);

onDeleteSuccess(() => {
  showDeleteConfirm.value = false;
  ui.toast('Request deleted', 'info');
  void router.replace('/client/my-requests');
});
onDeleteError(({ error }) => {
  showDeleteConfirm.value = false;
  toastUserError(ui, error, 'Could not delete the request.', 'post:delete');
});

function confirmDelete() {
  if (!post.value || deleting.value) return;
  void sendDelete(post.value.id);
}

function confirmAccept(hardStopDate: string) {
  if (!pendingBid.value) return;
  void sendAccept(pendingBid.value.id, hardStopDate);
}

// ── Carousel state ────────────────────────────────────────────────
// Tracks the active slide index for the bottom-left "n / N" pill. The
// carousel is native scroll-snap, so this just rounds scroll-position
// to slide width.
const carouselScroller = ref<HTMLDivElement | null>(null);
const carouselIndex = ref(0);
function onCarouselScroll() {
  const el = carouselScroller.value;
  if (!el) return;
  const w = el.clientWidth;
  if (!w) return;
  carouselIndex.value = Math.round(el.scrollLeft / w);
}

// ── Owner action sheet (kebab in the post header) ─────────────────
// Replaces the old bottom-of-page delete button with a state-aware
// menu. The post can be in one of three states:
//   - open: still accepting bids (closedAt missing, no accepted bid)
//   - closed: closedAt set but no accepted bid (manually closed)
//   - awarded: a bid has been accepted → an order exists
// The sheet renders close/reopen/delete/view-order conditionally.
const acceptedBid = computed(() => bids.value.find((b) => b.status === 'accepted') ?? null);

const postState = computed<SewPostActionsState>(() => {
  if (acceptedBid.value) return 'awarded';
  if (post.value?.closedAt) return 'closed';
  return 'open';
});

const showActionsSheet = ref(false);
function openActionsSheet() {
  showActionsSheet.value = true;
}

// Close-to-bids. Wired to PATCH /sew-posts/:id/close. The backend
// returns the updated post; we patch the local ref so the state
// transitions immediately (the actions sheet hides Close, surfaces
// Reopen, etc).
const {
  loading: closing,
  send: sendClose,
  onSuccess: onCloseSuccess,
  onError: onCloseError,
} = useRequest((id: string) => sewPostsApi.close(id), { immediate: false });
onCloseSuccess(({ data: updated }) => {
  if (post.value) post.value = updated;
  ui.toast('Request closed to new bids', 'info');
});
onCloseError(({ error }) => {
  toastUserError(ui, error, 'Could not close the request.', 'post:close');
});

const showCloseConfirm = ref(false);
function confirmClose() {
  if (!post.value) return;
  void sendClose(post.value.id);
  showCloseConfirm.value = false;
}

function onActionTriggered(action: SewPostAction) {
  if (!post.value) return;
  switch (action) {
    case 'close':
      // If there are live bids, route through a confirmation; otherwise
      // it's a no-op decision the user already made by tapping.
      if (post.value.bidCount > 0) showCloseConfirm.value = true;
      else void sendClose(post.value.id);
      break;
    case 'delete':
      showDeleteConfirm.value = true;
      break;
    case 'reopen': {
      // Live endpoint since the 2026-07-09 backend reconciliation.
      void sendReopen(post.value.id);
      break;
    }
    case 'view-order':
      // Nothing links a post/bid to its order id (Bid, SewPost and Order all
      // lack the field), so this can only land on the orders hub. Contract to
      // return it is BACKEND_TODO §8.x; the label says "Find order" until then.
      void router.push('/orders');
      break;
  }
}

usePageRefresh(() => Promise.all([reloadPost(), reloadBids()]));
</script>

<template>
  <SewPostDetailSkeleton v-if="loading && !post" />

  <template v-else-if="post">
    <!-- Header. Naked back arrow on the left, universal "Sew request"
         title, owner-only ellipsis (kebab) on the right that opens the
         state-aware actions sheet. -->
    <section
      class="px-5 pb-3 sticky top-0 z-50 bg-white flex items-center justify-between"
      style="padding-top: max(0.75rem, env(safe-area-inset-top))"
    >
      <BackButton fallback="/client/posts" />
      <h1 class="text-base font-bold text-cui-ink">Sew request</h1>
      <button
        v-if="isOwner"
        type="button"
        class="w-9 h-9 grid place-items-center text-cui-ink hover:text-cui-accent transition-colors -mr-1.5"
        aria-label="Request actions"
        @click="openActionsSheet"
      >
        <svg viewBox="0 0 24 24" class="w-5 h-5 fill-current" aria-hidden="true">
          <circle cx="12" cy="5" r="2" />
          <circle cx="12" cy="12" r="2" />
          <circle cx="12" cy="19" r="2" />
        </svg>
      </button>
      <span v-else class="w-9 h-9" />
    </section>

    <!-- Poster strip. Compact identity line above the carousel: avatar
         + name + meta + budget chip (and follow for non-owners). Lets
         the tailor read "who's asking and how much" in one glance
         before the visuals load. -->
    <section class="px-5 py-3 bg-white border-b border-cui-line">
      <header class="flex items-center gap-3">
        <RouterLink
          :to="`/clients/${post.clientId}`"
          class="flex items-center gap-3 min-w-0 flex-1 hover:opacity-90"
        >
          <AppAvatar :src="post.clientAvatarUrl" :name="post.clientName" size="sm" tone="warm" />
          <div class="min-w-0">
            <div class="text-sm font-bold text-cui-ink truncate">{{ post.clientName }}</div>
            <div class="text-xs text-cui-mute">
              {{ formatTimeAgo(post.createdAt) }} · <FashionIdChip :id="post.fashionId" />
            </div>
          </div>
        </RouterLink>
        <button
          v-if="!isOwner"
          type="button"
          :class="[
            'text-xs font-semibold px-2.5 py-1 rounded-btn border transition-colors tap-press shrink-0',
            isFollowing
              ? 'bg-white text-cui-accent border-cui-accent'
              : 'bg-cui-accent text-white border-cui-accent hover:bg-cui-accent-deep',
          ]"
          @click="toggleFollow"
        >
          {{ isFollowing ? 'Following' : 'Follow' }}
        </button>
      </header>
    </section>

    <!-- Carousel: the brief. Native scroll-snap. Container holds a
         consistent 4:5 portrait frame (fashion default) but images
         render with `object-contain` so nothing is cropped, the
         panel background fills any letterbox padding around non-4:5
         shots. Tagged-style cards keep their label gradient +
         Fashion-ID link so taps resolve to the source style. -->
    <section v-if="visuals.length" class="bg-cui-panel">
      <div class="relative aspect-[4/5] overflow-hidden">
        <div
          ref="carouselScroller"
          class="absolute inset-0 flex overflow-x-auto snap-x snap-mandatory no-scrollbar"
          @scroll.passive="onCarouselScroll"
        >
          <component
            :is="v.kind !== 'upload' && v.fashionId ? 'RouterLink' : 'div'"
            v-for="(v, i) in visuals"
            :key="`${v.kind}-${i}`"
            :to="v.kind !== 'upload' && v.fashionId ? resolveDest(v) : undefined"
            class="relative shrink-0 w-full h-full snap-start snap-always grid place-items-center"
          >
            <DemoVisualPlaceholder v-if="v.isDemo" />
            <img
              v-else-if="v.src"
              :src="v.src"
              :alt="v.label ?? 'Sew request visual'"
              loading="lazy"
              class="max-w-full max-h-full w-auto h-auto object-contain"
            />
            <div
              v-if="v.kind !== 'upload'"
              class="absolute inset-x-0 bottom-0 px-4 py-3 text-white bg-gradient-to-b from-transparent to-cui-ink/90 pointer-events-none"
            >
              <div class="text-xs font-medium tracking-wide uppercase text-white/80">
                Tagged · {{ v.kind }}
              </div>
              <div class="text-xs font-bold truncate">{{ v.label }}</div>
              <div v-if="v.fashionId" class="text-xs text-white/70 truncate">
                {{ v.fashionId }}
              </div>
            </div>
          </component>
        </div>
        <!-- Indicator pill. Mirrors ProductCarousel's idiom. -->
        <div
          v-if="visuals.length > 1"
          class="absolute bottom-3 left-3 z-10 bg-white/40 backdrop-blur-md rounded-full px-3 py-1 text-xs font-semibold text-cui-ink tabular-nums"
        >
          {{ carouselIndex + 1 }} / {{ visuals.length }}
        </div>
      </div>
    </section>

    <!-- Brief body: description + tags + meta grid. Sits below the
         carousel so the visuals lead. -->
    <section class="px-5 py-4 bg-white border-b border-cui-line">
      <p class="text-[15px] text-cui-ink leading-relaxed mb-3">{{ post.body }}</p>
      <div v-if="displayTags.length" class="flex flex-wrap gap-1.5 mb-3">
        <span
          v-for="t in displayTags"
          :key="t"
          class="text-xs font-medium bg-cui-panel text-cui-body px-2.5 py-1 rounded-md"
        >
          {{ t }}
        </span>
      </div>
      <dl class="grid grid-cols-2 gap-3 text-xs">
        <div>
          <dt class="text-cui-mute font-medium">Budget</dt>
          <dd class="text-cui-ink font-bold mt-0.5">{{ budgetLabel }}</dd>
        </div>
        <div v-if="post.desiredDeliveryDays">
          <dt class="text-cui-mute font-medium">Timeline</dt>
          <dd class="text-cui-ink font-bold mt-0.5">{{ post.desiredDeliveryDays }} days</dd>
        </div>
        <div v-if="post.location">
          <dt class="text-cui-mute font-medium">Location</dt>
          <dd class="text-cui-ink font-bold mt-0.5">{{ post.location }}</dd>
        </div>
        <div>
          <dt class="text-cui-mute font-medium">Bids</dt>
          <dd class="text-cui-ink font-bold mt-0.5">{{ post.bidCount }}</dd>
        </div>
      </dl>
    </section>

    <!-- ── Owner view: bids list with manage actions ── -->
    <section v-if="isOwner" class="px-5 py-4">
      <h2 class="text-sm font-bold text-cui-ink mb-3">
        {{ bids.length }} bid{{ bids.length === 1 ? '' : 's' }} received
      </h2>
      <AppEmptyState
        v-if="!bids.length"
        icon="inbox"
        title="Waiting on tailors"
        body="No bids yet. Tailors usually respond within a day, share your request to speed it up."
        pad="sm"
      />
      <ul class="grid gap-2.5">
        <li
          v-for="b in sortedBids"
          :key="b.id"
          :class="[
            'bg-white border rounded-card p-4 transition-colors',
            b.status === 'accepted'
              ? 'border-cui-ok bg-cui-ok/5'
              : b.status === 'declined'
                ? 'border-cui-line opacity-50'
                : b.status === 'shortlisted'
                  ? 'border-cui-accent'
                  : 'border-cui-line',
          ]"
        >
          <header class="flex items-center gap-2.5 mb-2">
            <div
              class="w-10 h-10 rounded-[14px] grid place-items-center font-bold text-cui-slate font-display text-base"
              :style="{ background: b.providerAvatarSwatch }"
            >
              {{
                b.providerName
                  .split(' ')
                  .map((s) => s[0])
                  .slice(0, 2)
                  .join('')
              }}
            </div>
            <div class="min-w-0 flex-1">
              <div class="text-sm font-bold text-cui-ink flex items-center gap-1.5">
                <span class="truncate">{{ b.providerName }}</span>
                <span
                  v-if="b.providerProSubscriber"
                  class="text-xs font-medium bg-cui-accent/10 text-cui-accent-deep px-1.5 py-0.5 rounded-md tracking-wide flex-shrink-0"
                >
                  PRO
                </span>
              </div>
              <div class="text-xs text-cui-mute">
                ★ {{ b.providerRating.toFixed(1) }} · {{ formatTimeAgo(b.createdAt) }}
              </div>
            </div>
            <span
              v-if="b.status === 'shortlisted'"
              class="text-xs font-medium bg-cui-accent/10 text-cui-accent-deep px-2 py-0.5 rounded-md tracking-wide"
              >SHORTLISTED</span
            >
            <span
              v-else-if="b.status === 'accepted'"
              class="text-xs font-medium bg-cui-ok text-white px-2 py-0.5 rounded-md tracking-wide"
              >ACCEPTED</span
            >
          </header>
          <div class="flex items-end justify-between mb-2.5">
            <div>
              <div class="text-2xl font-bold font-display text-cui-ink">
                {{ formatNaira(b.amount) }}
              </div>
              <div class="text-xs text-cui-mute mt-0.5">in {{ b.estimatedDays }} days</div>
            </div>
          </div>
          <p class="text-sm text-cui-body leading-relaxed mb-3">{{ b.message }}</p>
          <div v-if="b.status === 'pending' || b.status === 'shortlisted'" class="flex gap-2">
            <button
              v-if="b.status !== 'shortlisted'"
              type="button"
              class="flex-1 text-xs font-bold border border-cui-line rounded-lg py-2.5 hover:bg-cui-panel transition-colors"
              @click="shortlist(b.id)"
            >
              Shortlist
            </button>
            <span
              v-else
              class="flex-1 text-xs font-bold border border-cui-accent/30 bg-cui-accent/10 text-cui-accent-deep rounded-lg py-2.5 inline-flex items-center justify-center gap-1.5"
            >
              <svg
                viewBox="0 0 24 24"
                class="w-3.5 h-3.5 stroke-cui-accent-deep fill-none"
                stroke-width="2.5"
                stroke-linecap="round"
                stroke-linejoin="round"
              >
                <polyline points="20 6 9 17 4 12" />
              </svg>
              Shortlisted
            </span>
            <button
              type="button"
              class="flex-1 text-xs font-bold bg-cui-accent text-white rounded-lg py-2.5 hover:bg-cui-accent-deep transition-colors"
              @click="startAccept(b)"
            >
              Accept &amp; start
            </button>
          </div>
        </li>
      </ul>

      <!-- Bottom delete is gone, destructive actions now live in the
           state-aware ellipsis menu in the header. See
           SewPostActionsSheet. -->
    </section>

    <!-- ── Read-only inspiration view (non-owner) ── -->
    <section v-else class="px-5 py-5">
      <div class="bg-cui-panel border border-cui-line rounded-card px-4 py-4 text-center">
        <svg
          viewBox="0 0 24 24"
          class="w-8 h-8 stroke-cui-accent mx-auto mb-2 fill-none"
          stroke-width="1.7"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <path
            d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01z"
          />
        </svg>
        <div class="text-sm font-bold text-cui-ink">Trending style</div>
        <div class="text-xs text-cui-mute mt-1 leading-snug">
          You're viewing {{ post.clientName.split(' ')[0] }}'s public post for inspiration.
          {{ post.bidCount }} tailor{{ post.bidCount === 1 ? ' is' : 's are' }} already bidding.
        </div>
        <div class="mt-3 flex gap-2 justify-center">
          <RouterLink
            :to="`/clients/${post.clientId}`"
            class="text-xs font-bold border border-cui-line rounded-btn px-3 py-1.5 bg-white hover:border-cui-accent transition-colors"
          >
            View profile
          </RouterLink>
          <RouterLink
            to="/client/posts/new"
            class="text-xs font-bold bg-cui-accent text-white rounded-btn px-3 py-1.5 hover:bg-cui-accent-deep transition-colors"
          >
            Post a similar style
          </RouterLink>
        </div>
      </div>
    </section>

    <!-- Related requests rail. Horizontal scroll, 3-5 cards. Renders
         for both owner and non-owner views so it sits after the
         owner's bids list / the non-owner's inspiration card. Hidden
         when there's nothing relevant + not still loading (matches
         the home-rail empty-state pattern). -->
    <section
      v-if="loadingRelated || relatedRequests.length"
      class="bg-white pt-4 pb-2 border-t border-cui-line"
    >
      <div class="itta-section">
        <h2 class="itta-section-title">Related requests</h2>
        <RouterLink to="/client/posts" class="itta-section-link">View all ›</RouterLink>
      </div>
      <div class="flex gap-3 px-5 overflow-x-auto no-scrollbar">
        <template v-if="loadingRelated && !relatedRequests.length">
          <article
            v-for="i in 4"
            :key="`rrsk-${i}`"
            class="w-[150px] flex-shrink-0 bg-cui-panel rounded-card h-[200px]"
          />
        </template>
        <RouterLink
          v-for="r in relatedRequests"
          v-else
          :key="r.id"
          :to="`/client/posts/${r.id}`"
          class="w-[150px] flex-shrink-0 bg-white border border-cui-line rounded-card overflow-hidden hover:border-cui-accent transition-colors block"
        >
          <div class="aspect-square bg-cui-panel relative">
            <img
              v-if="r.visuals?.[0]?.src"
              :src="r.visuals[0].src"
              :alt="r.body.slice(0, 40)"
              loading="lazy"
              class="absolute inset-0 w-full h-full object-cover"
            />
          </div>
          <div class="px-3 py-2.5">
            <div class="text-xs font-semibold text-cui-accent-deep mb-1">
              {{
                r.budget.kind === 'open'
                  ? 'Open bid'
                  : formatNaira(r.budget.amount ?? 0, { compact: true })
              }}
            </div>
            <p class="text-xs text-cui-body leading-4 line-clamp-2">{{ r.body }}</p>
            <div class="text-xs text-cui-mute mt-1.5">
              {{ r.bidCount }} bid{{ r.bidCount === 1 ? '' : 's' }}
            </div>
          </div>
        </RouterLink>
      </div>
    </section>

    <!-- More to love. Trending designs feed for inspiration after the
         related requests rail. Reuses the home rail component so the
         visuals + tap-through behaviour match what the client sees on
         home. -->
    <HomeDesignsRail
      v-if="loadingTrending || moreToLove.length"
      title="More to love"
      link="/c/trending-designs"
      :designs="moreToLove"
      :loading="loadingTrending"
      key-prefix="ptl"
      @select="(d) => router.push(`/designs/${d.id}`)"
    />
  </template>

  <NotFoundState
    v-else
    icon="posts"
    title="Sew request not found"
    body="This request may have been deleted or closed."
    :primary="{ label: 'Browse requests', to: '/client/posts' }"
  />

  <HardStopPickerSheet
    v-if="pendingBid"
    v-model="showHardStop"
    :provider-name="pendingBid.providerName"
    :promised-date="pendingPromisedDate"
    :started-at="new Date().toISOString()"
    @confirm="confirmAccept"
  />

  <ConfirmSheet
    v-model="showDeleteConfirm"
    title="Delete this request?"
    body="Tailors won't see it any more and bids will be withdrawn. This can't be undone."
    confirm-label="Delete request"
    variant="danger"
    :loading="deleting"
    @confirm="confirmDelete"
  />

  <ConfirmSheet
    v-model="showCloseConfirm"
    title="Close this request?"
    body="No new bids will be accepted. Bids already placed will be dismissed."
    confirm-label="Close to bids"
    variant="danger"
    :loading="closing"
    @confirm="confirmClose"
  />

  <SewPostActionsSheet
    v-if="post"
    v-model="showActionsSheet"
    :state="postState"
    :bid-count="post.bidCount"
    @action="onActionTriggered"
  />
</template>
