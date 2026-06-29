<script setup lang="ts">
import { computed, ref } from 'vue';
import { RouterLink, useRoute, useRouter } from 'vue-router';
import BackButton from '@/components/layout/BackButton.vue';
import DetailPageSkeleton from '@/components/skeletons/DetailPageSkeleton.vue';
import AppAvatar from '@/components/ui/AppAvatar.vue';
import HardStopPickerSheet from '@/components/domain/HardStopPickerSheet.vue';
import ConfirmSheet from '@/components/ui/ConfirmSheet.vue';
import DemoVisualPlaceholder from '@/components/domain/DemoVisualPlaceholder.vue';
import { useRequest } from '@/services/alova';
import { sewPostsApi } from '@/services/api/sew-posts';
import { bidsApi } from '@/services/api/bids';
import { addDays } from '@/utils/deadline';
import type { PostVisual } from '@/types/domain';
import { useAuthStore } from '@/stores/auth';
import { useUiStore } from '@/stores/ui';
import { useWishlistStore } from '@/stores/wishlist';
import { buildDemoVisuals, parseDemoCount, stripDemoTags } from '@/utils/demo-visuals';
import { useGamificationTracker } from '@/composables/useGamificationTracker';
import { formatBudgetRange, formatNaira, formatTimeAgo } from '@/utils/format';
import type { SewPost, Bid } from '@/types/domain';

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

const { data: post, loading } = useRequest(() => sewPostsApi.detail(route.params.id as string), {
  immediate: true,
});

const { data: bids, send: reloadBids } = useRequest(
  () => bidsApi.listForPost(route.params.id as string),
  { immediate: true, initialData: [] as Bid[] },
);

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

const {
  send: sendAccept,
  onSuccess: onAcceptSuccess,
  onError: onAcceptError,
} = useRequest((bidId: string, hardStopDate: string) => bidsApi.accept(bidId, { hardStopDate }), {
  immediate: false,
});

onAcceptSuccess(({ data: result }) => {
  pendingBid.value = null;
  if (!result.order) return;
  void reloadBids();
  track('order-placed', {
    forRole: 'client',
    key: `order-placed-${result.order.id}`,
  });
  ui.toast(`Accepted ${result.bid.providerName}, order created`, 'success');
  void router.push(`/client/orders/${result.order.id}`);
});
onAcceptError(() => ui.toast('Could not accept the bid', 'error'));

// Owner-only delete. The endpoint 403s if the caller isn't the post's client
// and 409 if there are accepted bids / active orders (BACKEND_TODO §8.i).
// On success, route back to the My-requests list rather than leaving the user
// on a 404 page.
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
  ui.toast(error?.message || 'Could not delete the request', 'error');
});

function deletePost() {
  if (!post.value || deleting.value) return;
  showDeleteConfirm.value = true;
}

function confirmDelete() {
  if (!post.value || deleting.value) return;
  void sendDelete(post.value.id);
}

function confirmAccept(hardStopDate: string) {
  if (!pendingBid.value) return;
  void sendAccept(pendingBid.value.id, hardStopDate);
}
</script>

<template>
  <DetailPageSkeleton v-if="loading" />

  <template v-else-if="post">
    <!-- Header, flows into post body (no frosted edge, no border) -->
    <section
      class="px-5 pb-3 sticky top-0 z-50 bg-white flex items-center justify-between"
      style="padding-top: max(0.75rem, env(safe-area-inset-top))"
    >
      <BackButton fallback="/client/posts" />
      <h1 class="text-base font-bold text-ink-1">
        {{ isOwner ? 'Your post' : 'Sew post' }}
      </h1>
      <span class="w-9 h-9" />
    </section>

    <!-- Caption (poster · body · tags · budget) -->
    <section class="px-5 py-4 border-b border-line bg-white">
      <header class="flex items-center gap-3 mb-3">
        <RouterLink
          :to="`/clients/${post.clientId}`"
          class="flex items-center gap-3 min-w-0 flex-1 hover:opacity-90"
        >
          <AppAvatar
            :id="post.clientId"
            :src="post.clientAvatarUrl"
            :name="post.clientName"
            size="md"
            tone="warm"
          />
          <div class="min-w-0">
            <div class="text-sm font-bold text-ink-1 truncate">{{ post.clientName }}</div>
            <div class="text-[11px] text-ink-3">
              {{ formatTimeAgo(post.createdAt) }} · {{ post.fashionId }}
            </div>
          </div>
        </RouterLink>
        <button
          v-if="!isOwner"
          type="button"
          :class="[
            'text-xs font-bold px-3 py-1.5 rounded-btn border-[1.5px] transition-colors tap-press',
            isFollowing
              ? 'bg-white text-navy-1 border-navy-1'
              : 'bg-navy-1 text-white border-navy-1 hover:bg-navy-2',
          ]"
          @click="toggleFollow"
        >
          {{ isFollowing ? 'Following' : 'Follow' }}
        </button>
        <span
          v-else
          :class="[
            'text-[8.5px] font-bold px-2.5 py-1 rounded-lg tracking-wider',
            post.budget.kind === 'open'
              ? 'bg-teal-light text-teal'
              : 'bg-gold-light text-gold-dark',
          ]"
        >
          {{
            post.budget.kind === 'open'
              ? 'OPEN BID'
              : formatNaira(post.budget.amount ?? 0, { compact: true })
          }}
        </span>
      </header>
      <p class="text-[15px] text-ink-1 leading-relaxed mb-3">{{ post.body }}</p>
      <div class="flex flex-wrap gap-1.5 mb-3">
        <span
          v-for="t in displayTags"
          :key="t"
          class="text-[10px] font-semibold bg-warm text-ink-2 px-2.5 py-1 rounded-md"
        >
          {{ t }}
        </span>
      </div>
      <dl class="grid grid-cols-2 gap-3 text-[12px]">
        <div>
          <dt class="text-ink-3 font-semibold">Budget</dt>
          <dd class="text-ink-1 font-bold mt-0.5">{{ budgetLabel }}</dd>
        </div>
        <div v-if="post.desiredDeliveryDays">
          <dt class="text-ink-3 font-semibold">Timeline</dt>
          <dd class="text-ink-1 font-bold mt-0.5">{{ post.desiredDeliveryDays }} days</dd>
        </div>
        <div v-if="post.location">
          <dt class="text-ink-3 font-semibold">Location</dt>
          <dd class="text-ink-1 font-bold mt-0.5">{{ post.location }}</dd>
        </div>
        <div>
          <dt class="text-ink-3 font-semibold">Bids</dt>
          <dd class="text-ink-1 font-bold mt-0.5">{{ post.bidCount }}</dd>
        </div>
      </dl>
    </section>

    <!-- Visuals (uploaded images + tagged-style references), DOWN -->
    <section v-if="visuals.length" class="px-5 py-4 border-b border-line">
      <div class="grid grid-cols-2 gap-2">
        <RouterLink
          v-for="(v, i) in visuals"
          :key="`${v.kind}-${i}`"
          :to="v.kind !== 'upload' && v.fashionId ? resolveDest(v) : '#'"
          :class="[
            'relative aspect-square rounded-[14px] overflow-hidden bg-warm block',
            v.kind === 'upload' && 'pointer-events-none',
          ]"
        >
          <DemoVisualPlaceholder v-if="v.isDemo" />
          <img
            v-else-if="v.src"
            :src="v.src"
            :alt="v.label ?? 'Post visual'"
            loading="lazy"
            class="absolute inset-0 w-full h-full object-cover"
          />
          <div
            v-if="!v.isDemo"
            class="absolute inset-0 mix-blend-multiply opacity-40"
            :style="{ background: v.swatch }"
          />
          <div
            v-if="v.kind !== 'upload'"
            class="absolute inset-x-0 bottom-0 px-2.5 py-1.5 text-white bg-gradient-to-b from-transparent to-navy-1/85"
          >
            <div class="text-[8.5px] font-bold tracking-wider uppercase text-gold">
              Tagged · {{ v.kind }}
            </div>
            <div class="text-[11px] font-bold truncate">{{ v.label }}</div>
            <div v-if="v.fashionId" class="text-[9px] text-white/70 truncate">
              {{ v.fashionId }}
            </div>
          </div>
        </RouterLink>
      </div>
    </section>

    <!-- ── Owner view: bids list with manage actions ── -->
    <section v-if="isOwner" class="px-5 py-4">
      <h2 class="text-sm font-bold text-ink-1 mb-3">
        {{ bids.length }} bid{{ bids.length === 1 ? '' : 's' }} received
      </h2>
      <div v-if="!bids.length" class="text-center text-ink-3 text-sm py-6">No bids yet.</div>
      <ul class="grid gap-2.5">
        <li
          v-for="b in sortedBids"
          :key="b.id"
          :class="[
            'bg-white border-[1.5px] rounded-card p-4 transition-colors',
            b.status === 'accepted'
              ? 'border-teal bg-teal-light/40'
              : b.status === 'declined'
                ? 'border-line opacity-50'
                : b.status === 'shortlisted'
                  ? 'border-gold'
                  : 'border-line',
          ]"
        >
          <header class="flex items-center gap-2.5 mb-2">
            <div
              class="w-10 h-10 rounded-[14px] grid place-items-center font-bold text-navy-3 font-display text-base"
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
              <div class="text-sm font-bold text-ink-1 flex items-center gap-1.5">
                <span class="truncate">{{ b.providerName }}</span>
                <span
                  v-if="b.providerProSubscriber"
                  class="text-[8px] font-bold bg-gold text-navy-1 px-1.5 py-0.5 rounded-md tracking-wider flex-shrink-0"
                >
                  PRO
                </span>
              </div>
              <div class="text-[11px] text-ink-3">
                ★ {{ b.providerRating.toFixed(1) }} · {{ formatTimeAgo(b.createdAt) }}
              </div>
            </div>
            <span
              v-if="b.status === 'shortlisted'"
              class="text-[9px] font-bold bg-gold-light text-gold-dark px-2 py-0.5 rounded-md tracking-wider"
              >SHORTLISTED</span
            >
            <span
              v-else-if="b.status === 'accepted'"
              class="text-[9px] font-bold bg-teal text-white px-2 py-0.5 rounded-md tracking-wider"
              >ACCEPTED</span
            >
          </header>
          <div class="flex items-end justify-between mb-2.5">
            <div>
              <div class="text-2xl font-bold font-display text-navy-1">
                {{ formatNaira(b.amount) }}
              </div>
              <div class="text-[11px] text-ink-3 mt-0.5">in {{ b.estimatedDays }} days</div>
            </div>
          </div>
          <p class="text-[13px] text-ink-2 leading-relaxed mb-3">{{ b.message }}</p>
          <div v-if="b.status === 'pending' || b.status === 'shortlisted'" class="flex gap-2">
            <button
              v-if="b.status !== 'shortlisted'"
              type="button"
              class="flex-1 text-xs font-bold border border-line rounded-lg py-2.5 hover:bg-warm transition-colors"
              @click="shortlist(b.id)"
            >
              Shortlist
            </button>
            <span
              v-else
              class="flex-1 text-xs font-bold border border-gold bg-gold-light text-gold-dark rounded-lg py-2.5 inline-flex items-center justify-center gap-1.5"
            >
              <svg
                viewBox="0 0 24 24"
                class="w-3.5 h-3.5 stroke-gold-dark fill-none"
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
              class="flex-1 text-xs font-bold bg-navy-1 text-white rounded-lg py-2.5 hover:bg-navy-2 transition-colors"
              @click="startAccept(b)"
            >
              Accept &amp; start
            </button>
          </div>
        </li>
      </ul>

      <!-- Owner-only destructive action. Quiet footer placement so it doesn't
           compete with the manage-bids workflow above. Confirmation prompt
           lives in the handler. -->
      <div class="mt-6 pt-4 border-t border-line/50 flex justify-center">
        <button
          type="button"
          class="text-[12px] font-bold text-coral hover:underline disabled:opacity-50"
          :disabled="deleting"
          @click="deletePost"
        >
          {{ deleting ? 'Deleting…' : 'Delete this request' }}
        </button>
      </div>
    </section>

    <!-- ── Read-only inspiration view (non-owner) ── -->
    <section v-else class="px-5 py-5">
      <div class="bg-warm border border-line rounded-card px-4 py-4 text-center">
        <svg
          viewBox="0 0 24 24"
          class="w-8 h-8 stroke-gold mx-auto mb-2 fill-none"
          stroke-width="1.7"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <path
            d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01z"
          />
        </svg>
        <div class="text-sm font-bold text-ink-1">Trending style</div>
        <div class="text-[12px] text-ink-3 mt-1 leading-snug">
          You're viewing {{ post.clientName.split(' ')[0] }}'s public post for inspiration.
          {{ post.bidCount }} tailor{{ post.bidCount === 1 ? ' is' : 's are' }} already bidding.
        </div>
        <div class="mt-3 flex gap-2 justify-center">
          <RouterLink
            :to="`/clients/${post.clientId}`"
            class="text-xs font-bold border border-line rounded-btn px-3 py-1.5 bg-white hover:border-gold transition-colors"
          >
            View profile
          </RouterLink>
          <RouterLink
            to="/client/posts/new"
            class="text-xs font-bold bg-navy-1 text-white rounded-btn px-3 py-1.5 hover:bg-navy-2 transition-colors"
          >
            Post a similar style
          </RouterLink>
        </div>
      </div>
    </section>
  </template>

  <main v-else class="min-h-[60vh] grid place-items-center text-ink-3">Post not found.</main>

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
</template>
