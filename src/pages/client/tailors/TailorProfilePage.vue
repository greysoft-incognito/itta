<script setup lang="ts">
import { copyToClipboard } from '@/utils/clipboard';
import { computed, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import HeroShell from '@/components/layout/HeroShell.vue';
import DetailPageSkeleton from '@/components/skeletons/DetailPageSkeleton.vue';
import BottomActionBar from '@/components/layout/BottomActionBar.vue';
import AppAvatar from '@/components/ui/AppAvatar.vue';
import CatalogCard from '@/components/domain/CatalogCard.vue';
import VerifiedBadge from '@/components/domain/VerifiedBadge.vue';
import ReportSheet from '@/components/domain/ReportSheet.vue';
import NotFoundState from '@/components/ui/NotFoundState.vue';
import AppTabs from '@/components/ui/AppTabs.vue';
import { usePagination, useRequest, useWatcher } from '@/services/alova';
import { tailorsApi } from '@/services/api/tailors';
import { reportsApi } from '@/services/api/reports';
import { blocksApi } from '@/services/api/blocks';
import type { ReportReason } from '@/types/domain';
import { formatTimeAgo } from '@/utils/format';
import { squareImage } from '@/utils/images';
import { reliabilityLabel, effectiveRating } from '@/utils/deadline';
import { useAuthStore } from '@/stores/auth';
import { filterByContentPref } from '@/utils/content-pref';
import type { Client } from '@/types/domain';
import { useUiStore } from '@/stores/ui';
import { useWishlistStore } from '@/stores/wishlist';
import { useGamificationTracker } from '@/composables/useGamificationTracker';
import { dayKey } from '@/utils/gamification';
import { toastUserError } from '@/utils/user-error';

const auth = useAuthStore();
const { track } = useGamificationTracker();
const ui = useUiStore();
const wishlist = useWishlistStore();

const route = useRoute();
const router = useRouter();

// Resolve by either the profile id (/tailors/:id) or the public handle
// (/tailors/@:handle), depending on which route matched.
const id = route.params.id as string | undefined;
const handle = route.params.handle as string | undefined;
const tab = ref<'portfolio' | 'catalogs' | 'reviews'>('portfolio');

// Single-object detail starts null (template guards with v-if); the request throws
// on 404, the template falls through to "not found".
const { data: tailor, loading } = useRequest(
  () => (handle ? tailorsApi.detailByHandle(handle) : tailorsApi.detail(id as string)),
  { immediate: true },
).onSuccess(({ data }) => {
  if (data && data.id !== auth.user?.id) {
    track('tailor-viewed', {
      forRole: 'client',
      key: `viewed-${data.id}-${dayKey(Date.now())}`,
    });
  }
});

// Related lists need the resolved tailor's id, so they fire once it loads.
const tailorId = computed(() => tailor.value?.id);
const { data: portfolioRaw } = useWatcher(
  () => tailorsApi.portfolio(tailorId.value as string),
  [tailorId],
  { immediate: false, initialData: [] },
);
// Apply the signed-in Client's content-gender preference. Items tagged
// 'unisex' (or untagged) always show; the filter is a no-op when pref='all'
// or when the viewer isn't a Client (Tailor/Seller browsing).
const contentPref = computed(() => (auth.user as Client | null)?.contentGender ?? 'all');
const portfolio = computed(() => filterByContentPref(portfolioRaw.value, contentPref.value));
const {
  data: catalogs,
  total: catalogTotal,
  isLastPage: catalogsLastPage,
  fetching: catalogsFetching,
  page: catalogPage,
} = usePagination(
  (page, pageSize) => tailorsApi.catalogs(tailorId.value as string, { page, perPage: pageSize }),
  {
    data: (r) => r.data,
    total: (r) => r.meta.total,
    append: true,
    initialPageSize: 20,
    immediate: false,
    watchingStates: [tailorId],
  },
);
const { data: reviews } = useWatcher(
  () => tailorsApi.reviews(tailorId.value as string),
  [tailorId],
  { immediate: false, initialData: [] },
);

const specStr = computed(() => (tailor.value?.specialisms ?? []).join(' · '));
const typeLabel = computed(() => {
  const labels: Record<string, string> = {
    tailor: 'Tailor',
    designer: 'Designer',
    seller: 'Seller',
    stylist: 'Stylist',
    'fabric-vendor': 'Fabric vendor',
  };
  return tailor.value?.tailorType ? (labels[tailor.value.tailorType] ?? null) : null;
});
const reliability = computed(() => {
  const score = tailor.value?.reliabilityScore;
  if (score == null) return null;
  return { score, ...reliabilityLabel(score) };
});
const effRating = computed(() => {
  if (!tailor.value) return 0;
  const score = tailor.value.reliabilityScore;
  return score == null ? tailor.value.rating : effectiveRating(tailor.value.rating, score);
});

// True when this Tailor profile is one of the signed-in person's own
// profiles. Compares against every linked account's user id (not just the
// active one) so a Client browsing their own Tailor profile is also
// recognised as self, the active-only check missed that case and showed
// a Follow button on the user's own page.
const isSelf = computed(() => {
  const id = tailor.value?.id;
  if (!id) return false;
  return auth.linkedAccounts.some((a) => a.user.id === id);
});
const isFollowing = computed(() => (tailor.value ? wishlist.hasTailor(tailor.value.id) : false));
function toggleFollow() {
  if (!tailor.value) return;
  const was = isFollowing.value;
  wishlist.toggleTailor(tailor.value.id);
  ui.toast(was ? `Unfollowed ${tailor.value.name}` : `Following ${tailor.value.name}`, 'success');
}

function sendRequest() {
  if (!tailor.value) return;
  void router.push({
    path: '/client/sew-request',
    // The flow resolves the tailor by handle.
    query: { tailor: tailor.value.username },
  });
}

// ─── Moderation: report + block ──────────────────────────────────────────────
const reportOpen = ref(false);
const blocked = ref(false);
const blocking = ref(false);

async function submitReport(payload: { reason: ReportReason; details: string }) {
  if (!tailor.value) return;
  try {
    await reportsApi.create({
      targetType: 'tailor',
      targetId: tailor.value.id,
      reason: payload.reason,
      details: payload.details || undefined,
    });
    ui.toast('Report submitted, thank you', 'success');
  } catch (e) {
    toastUserError(ui, e, 'Could not submit the report');
  }
}

async function toggleBlock() {
  if (!tailor.value || blocking.value) return;
  const id = tailor.value.id;
  const name = tailor.value.name;
  blocking.value = true;
  try {
    if (blocked.value) {
      await blocksApi.unblockTailor(id);
      blocked.value = false;
      ui.toast(`Unblocked ${name}`, 'success');
    } else {
      await blocksApi.blockTailor(id);
      blocked.value = true;
      ui.toast(`Blocked ${name}`, 'success');
    }
  } catch (e) {
    toastUserError(ui, e, 'Could not update block');
  } finally {
    blocking.value = false;
  }
}

function openCatalog(id: string) {
  void router.push(`/catalogs/${id}`);
}

// Star pip count helper
function stars(n: number) {
  return Array.from({ length: 5 }, (_, i) => i < Math.round(n));
}

async function shareProfile() {
  const url = window.location.href;
  const title = tailor.value?.name ?? 'Itta';
  if (typeof navigator.share === 'function') {
    try {
      await navigator.share({ title, url });
    } catch {
      /* share sheet dismissed */
    }
    return;
  }
  const ok = await copyToClipboard(url);
  ui.toast(ok ? 'Profile link copied' : 'Could not copy the link', ok ? 'success' : 'info');
}
</script>

<template>
  <DetailPageSkeleton v-if="loading" />

  <template v-else-if="tailor">
    <HeroShell
      title="Tailor"
      back-fallback="/client"
      gradient="linear-gradient(160deg, #0f172a 30%, #3730a3 160%)"
    >
      <template #action>
        <button
          type="button"
          class="w-9 h-9 rounded-full bg-white/10 grid place-items-center"
          aria-label="Share"
          @click="shareProfile"
        >
          <svg
            viewBox="0 0 24 24"
            class="w-4 h-4 stroke-white fill-none"
            stroke-width="2.5"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <circle cx="18" cy="5" r="3" />
            <circle cx="6" cy="12" r="3" />
            <circle cx="18" cy="19" r="3" />
            <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
            <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
          </svg>
        </button>
      </template>

      <div class="mb-3">
        <AppAvatar
          :name="tailor.name"
          size="xl"
          tone="gold"
          shape="square"
          :src="tailor.avatarUrl"
          :online="tailor.online"
        />
      </div>
      <h1 class="relative z-10 font-display text-2xl text-white flex items-center gap-1.5">
        <span class="truncate">{{ tailor.name }}</span>
        <VerifiedBadge :tier="tailor.verifiedTier ?? 0" :size="18" />
      </h1>
      <div
        v-if="typeLabel"
        class="relative z-10 inline-block mt-1.5 text-[10px] leading-4 font-medium tracking-wide uppercase bg-white/15 text-white px-2 py-0.5 rounded-md"
      >
        {{ typeLabel }}
      </div>
      <div class="relative z-10 text-xs text-white/50 mt-1 flex items-center gap-1.5">
        <svg viewBox="0 0 24 24" class="w-3 h-3 stroke-white/70 fill-none" stroke-width="2">
          <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z" />
          <circle cx="12" cy="10" r="3" />
        </svg>
        {{ tailor.location }}
      </div>
      <div class="relative z-10 text-xs text-white/80 font-medium mt-1.5">
        {{ specStr
        }}<span v-if="tailor.proSubscriber" class="uppercase">
          · {{ tailor.plan?.name ?? 'Pro' }}</span
        >
      </div>
      <div v-if="reliability" class="relative z-10 mt-2">
        <span
          :class="[
            'inline-flex items-center gap-1 text-xs font-medium px-2 py-1 rounded-md tracking-wide',
            reliability.tone === 'teal' && 'bg-cui-ok text-white',
            reliability.tone === 'gold' && 'bg-cui-warn text-white',
            reliability.tone === 'coral' && 'bg-cui-err text-white',
          ]"
        >
          <svg viewBox="0 0 24 24" class="w-3 h-3 stroke-current fill-none" stroke-width="2.5">
            <circle cx="12" cy="12" r="10" />
            <polyline points="12 6 12 12 16 14" />
          </svg>
          {{ reliability.label }} · {{ reliability.score }}% on-time
        </span>
      </div>

      <div class="relative z-10 mt-4 grid grid-cols-5 bg-white/[0.06] rounded-t-2xl p-3">
        <div class="text-center">
          <div class="text-base font-bold font-display">{{ tailor.followerCount ?? 0 }}</div>
          <div class="text-[10px] leading-4 text-white/45 font-medium tracking-wide">FOLLOWERS</div>
        </div>
        <div class="text-center border-l border-white/10">
          <div class="text-base font-bold font-display">{{ tailor.reviewCount }}</div>
          <div class="text-[10px] leading-4 text-white/45 font-medium tracking-wide">REVIEWS</div>
        </div>
        <div class="text-center border-l border-white/10">
          <div class="text-base font-bold font-display">{{ effRating.toFixed(1) }}</div>
          <div class="text-[10px] leading-4 text-white/45 font-medium tracking-wide">RATING</div>
        </div>
        <div class="text-center border-l border-white/10">
          <div class="text-base font-bold font-display">{{ tailor.completedJobs }}</div>
          <div class="text-[10px] leading-4 text-white/45 font-medium tracking-wide">COMPLETED</div>
        </div>
        <div class="text-center border-l border-white/10">
          <div class="text-base font-bold font-display">{{ tailor.avgTurnaroundDays }}d</div>
          <div class="text-[10px] leading-4 text-white/45 font-medium tracking-wide">AVG TIME</div>
        </div>
      </div>

      <div v-if="!isSelf" class="mt-3">
        <button
          type="button"
          :class="[
            'w-full py-2.5 rounded-btn text-sm font-bold transition-colors tap-press inline-flex items-center justify-center gap-1.5',
            isFollowing
              ? 'bg-white/15 text-white border-[1.5px] border-white/70'
              : 'bg-white text-cui-ink hover:bg-white/90',
          ]"
          @click="toggleFollow"
        >
          <svg
            v-if="isFollowing"
            viewBox="0 0 24 24"
            class="w-4 h-4 stroke-current fill-none"
            stroke-width="2.5"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <polyline points="20 6 9 17 4 12" />
          </svg>
          {{ isFollowing ? 'Following' : 'Follow' }}
        </button>
        <div class="flex items-center justify-center gap-4 mt-2.5">
          <button
            type="button"
            class="text-xs font-medium text-white/55 hover:text-white tap-press"
            @click="reportOpen = true"
          >
            Report
          </button>
          <span class="text-white/20">·</span>
          <button
            type="button"
            :disabled="blocking"
            class="text-xs font-medium text-white/55 hover:text-white tap-press disabled:opacity-50"
            @click="toggleBlock"
          >
            {{ blocked ? 'Unblock' : 'Block' }}
          </button>
        </div>
      </div>
    </HeroShell>

    <ReportSheet v-model="reportOpen" :target-label="`${tailor.name}`" @submit="submitReport" />

    <!-- Tabs -->
    <AppTabs
      v-model="tab"
      :tabs="[
        { key: 'portfolio', label: 'Portfolio', badge: portfolio.length || null },
        { key: 'catalogs', label: 'Catalogs', badge: catalogTotal || null },
        { key: 'reviews', label: 'Reviews', badge: reviews.length || null },
      ]"
    />

    <!-- Tab content: Portfolio -->
    <section v-if="tab === 'portfolio'" class="pb-32 bg-white">
      <div class="itta-section">
        <h2 class="itta-section-title">Recent work</h2>
        <span class="itta-section-link">{{ portfolio.length }} pieces</span>
      </div>
      <div v-if="!portfolio.length" class="text-center text-cui-mute text-sm py-10">
        No portfolio yet.
      </div>
      <div v-else class="grid grid-cols-2 gap-2.5 px-5">
        <article
          v-for="p in portfolio"
          :key="p.id"
          class="aspect-square rounded-[14px] relative overflow-hidden bg-cui-panel"
        >
          <img
            :src="p.imageUrl || squareImage(`portfolio-${p.id}`)"
            :alt="p.garmentTag ?? ''"
            loading="lazy"
            class="absolute inset-0 w-full h-full object-cover"
          />
          <div
            v-if="!p.imageUrl"
            class="absolute inset-0 mix-blend-multiply opacity-30"
            :style="{ background: p.swatch }"
          />
          <div
            v-if="p.garmentTag"
            class="absolute bottom-2 left-2 text-[10px] leading-4 font-medium text-white bg-cui-ink/60 backdrop-blur px-2 py-0.5 rounded-md uppercase tracking-wide z-10"
          >
            {{ p.garmentTag }}
          </div>
        </article>
      </div>
    </section>

    <!-- Tab content: Catalogs -->
    <section v-if="tab === 'catalogs'" class="pb-32 bg-white">
      <div class="itta-section">
        <h2 class="itta-section-title">Design catalogs</h2>
        <span class="itta-section-link">{{ catalogTotal ?? 0 }} collections</span>
      </div>
      <div
        v-if="!catalogsFetching && catalogs.length === 0"
        class="text-center text-cui-mute text-sm py-10"
      >
        No catalogs yet.
      </div>
      <div class="grid gap-2.5 px-5">
        <CatalogCard v-for="c in catalogs" :key="c.id" :catalog="c" @click="openCatalog(c.id)" />
      </div>
      <div v-if="!catalogsLastPage" class="flex justify-center pt-4">
        <button
          type="button"
          class="text-sm font-medium text-cui-accent"
          :disabled="catalogsFetching"
          @click="catalogPage += 1"
        >
          {{ catalogsFetching ? 'Loading…' : 'Load more' }}
        </button>
      </div>
    </section>

    <!-- Tab content: Reviews -->
    <section v-if="tab === 'reviews'" class="pb-32 px-5 bg-white">
      <div class="flex items-center gap-4 py-5 border-b border-cui-line mb-3">
        <div class="font-display text-5xl font-bold text-cui-ink">
          {{ tailor.rating.toFixed(1) }}
        </div>
        <div>
          <div class="flex gap-0.5 text-cui-accent mb-1">
            <svg
              v-for="(filled, i) in stars(tailor.rating)"
              :key="i"
              viewBox="0 0 24 24"
              class="w-4 h-4 stroke-cui-accent"
              :class="filled ? 'fill-cui-accent' : 'fill-none'"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <polygon
                points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"
              />
            </svg>
          </div>
          <div class="text-xs text-cui-mute font-medium">
            {{ tailor.reviewCount }} reviews from real Clients
          </div>
        </div>
      </div>

      <div v-if="!reviews.length" class="text-center text-cui-mute text-sm py-10">
        No reviews yet.
      </div>
      <ul v-else class="grid gap-3">
        <li
          v-for="r in reviews"
          :key="r.id"
          class="bg-white border border-cui-line rounded-card p-4"
        >
          <header class="flex items-center gap-2.5 mb-2">
            <div
              class="w-9 h-9 rounded-full bg-cui-panel grid place-items-center text-xs font-bold text-cui-slate"
            >
              {{ r.clientInitials }}
            </div>
            <div class="min-w-0 flex-1">
              <div class="text-sm font-bold text-cui-ink truncate">{{ r.clientName }}</div>
              <div class="flex items-center gap-1 mt-0.5">
                <svg
                  v-for="(filled, i) in stars(r.rating)"
                  :key="i"
                  viewBox="0 0 24 24"
                  class="w-3 h-3 stroke-cui-accent"
                  :class="filled ? 'fill-cui-accent' : 'fill-none'"
                  stroke-width="2"
                >
                  <polygon
                    points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"
                  />
                </svg>
                <span class="text-xs text-cui-mute ml-1">{{ formatTimeAgo(r.createdAt) }}</span>
              </div>
            </div>
            <span
              v-if="r.garmentTag"
              class="text-xs font-medium bg-cui-panel text-cui-body px-2 py-0.5 rounded-md"
            >
              {{ r.garmentTag }}
            </span>
          </header>
          <p class="text-sm text-cui-body leading-relaxed">{{ r.body }}</p>
          <div v-if="r.providerReply" class="mt-2.5 pl-3 border-l-2 border-cui-accent">
            <div class="text-xs font-medium text-cui-accent-deep tracking-wide mb-0.5">
              TAILOR REPLIED
            </div>
            <p class="text-xs text-cui-body leading-relaxed">{{ r.providerReply }}</p>
          </div>
        </li>
      </ul>
    </section>

    <BottomActionBar v-if="!isSelf" label="Send a request" variant="primary" @click="sendRequest" />
  </template>

  <NotFoundState
    v-else
    icon="tailor"
    title="Tailor not found"
    body="This tailor profile may have been removed, or the link is out of date."
    :primary="{ label: 'Browse tailors', to: '/tailors' }"
  />
</template>
