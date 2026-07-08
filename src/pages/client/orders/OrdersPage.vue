<script setup lang="ts">
// Unified "My orders" surface — single destination for every transactional
// thing on a user's account. Three previously-separate surfaces fold in:
//   - Tailoring (bespoke sew jobs)   ← was /client/orders
//   - Shop      (marketplace buys)   ← was /purchases
//   - Rentals   (booked rentals)     ← was /client/rentals
//
// Reads as a single list (no banner, no hero) with text-only tab filtering
// across kind, grouped by Active vs Completed. Each row carries an inline
// kind-tag so a glance tells the user what type of transaction it is, and
// taps route to the kind-appropriate detail page (each has its own
// lifecycle so we don't unify the detail).
defineOptions({ name: 'OrdersPage' });
import { computed, ref, watch } from 'vue';
import { RouterLink, useRoute, useRouter } from 'vue-router';
import BackButton from '@/components/layout/BackButton.vue';
import AppEmptyState from '@/components/ui/AppEmptyState.vue';
import AppSkeleton from '@/components/ui/AppSkeleton.vue';
import MilestoneTracker from '@/components/domain/MilestoneTracker.vue';
import IconSearch from '@/components/icons/IconSearch.vue';
import IconX from '@/components/icons/IconX.vue';
import { useRequest } from '@/services/alova';
import { ordersApi } from '@/services/api/orders';
import { marketplaceOrdersApi } from '@/services/api/marketplaceOrders';
import { rentalsApi } from '@/services/api/rentals';
import { daysBetween } from '@/utils/rentals';
import { formatNaira, formatTimeAgo } from '@/utils/format';
import { designImageFor, marketImageFor } from '@/utils/images';
import type {
  Order,
  MarketplaceOrder,
  Rental,
  Milestone,
  MilestoneStage,
  FashionId,
} from '@/types/domain';

type Kind = 'tailoring' | 'shop' | 'rental';
type TabKey = 'all' | Kind;

/**
 * Lifecycle bucket each row falls into. Used by the `?status=`
 * URL filter (driven from the profile-page order strip). One row
 * can only belong to one bucket so the filtered counts stay
 * deterministic; mapping is per-kind in the row builders below.
 */
type Stage = 'in-progress' | 'delivered' | 'to-review' | 'disputed' | 'closed';

interface OrderRow {
  id: string;
  /** Human-readable ID shown on the row + searched against. Tailoring +
   *  Rental use their Fashion ID (`ITT-O-…` / `ITT-R-…`); shop orders
   *  show a `#`-prefixed last-6 of the order id until the backend
   *  ships a real human-readable order code. */
  displayId: string;
  kind: Kind;
  title: string;
  subtitle: string;
  imageUrl?: string;
  swatch: string;
  status: { label: string; tone: string };
  price: number;
  createdAt: string;
  isActive: boolean;
  /** Lifecycle bucket — see Stage type. */
  stage: Stage;
  href: string;
  /** Sewing-progress milestones — tailoring rows only, drives the
   *  compact MilestoneTracker rendered below the row body so an
   *  at-a-glance "where is this job?" is always visible without
   *  drilling into the detail page. */
  milestones?: Milestone[];
  currentStage?: MilestoneStage;
}

// Rentals the user has booked.
const { data: myRentals } = useRequest(() => rentalsApi.mine(), {
  immediate: true,
  initialData: [] as Rental[],
});

// Tailoring orders (bespoke sew jobs the user commissioned).
const { data: tailoringRes, loading: loadingTailoring } = useRequest(
  () => ordersApi.list({ perPage: 50 }),
  { immediate: true },
);

// Marketplace purchases (ready-made items the user bought).
const { data: shopRes, loading: loadingShop } = useRequest(
  () => marketplaceOrdersApi.mine({ perPage: 50 }),
  { immediate: true },
);

const loading = computed(() => loadingTailoring.value || loadingShop.value);

// ─── Normalisation ─────────────────────────────────────────────────────
// Each source maps to the same OrderRow shape so the list rendering is
// kind-agnostic. Status tones are semantic: ok-green (positive/settled),
// warn-amber (active/pending), err-red (disputed/overdue/refunded),
// neutral panel (terminal states) — same visual language, distinct
// signals.

// Active-milestone label lookup. The card only surfaces the current
// stage by name — the full vertical timeline (with dates, notes,
// photos) lives on /client/orders/:id.
const STAGE_LABELS: Record<MilestoneStage, string> = {
  'request-accepted': 'Request accepted',
  'fabric-received': 'Fabric received',
  'cutting-started': 'Cutting started',
  'sewing-in-progress': 'Sewing in progress',
  delivered: 'Delivered',
  'review-rating': 'Review',
};
function stageLabel(stage: MilestoneStage): string {
  return STAGE_LABELS[stage] ?? stage;
}

const KIND_LABELS: Record<Kind, string> = {
  tailoring: 'TAILORING',
  shop: 'SHOP',
  rental: 'RENTAL',
};

const KIND_TONES: Record<Kind, string> = {
  tailoring: 'text-cui-slate',
  shop: 'text-cui-slate',
  rental: 'text-cui-slate',
};

const TAILORING_TONES: Record<Order['status'], { label: string; tone: string }> = {
  active: { label: 'in progress', tone: 'bg-cui-warn/10 text-cui-warn' },
  completed: { label: 'completed', tone: 'bg-cui-ok/10 text-cui-ok' },
  disputed: { label: 'disputed', tone: 'bg-cui-err/10 text-cui-err' },
  cancelled: { label: 'cancelled', tone: 'bg-cui-panel text-cui-mute' },
};

const SHOP_TONES: Record<MarketplaceOrder['status'], { label: string; tone: string }> = {
  pending_payment: { label: 'pending payment', tone: 'bg-cui-panel text-cui-body' },
  paid: { label: 'paid', tone: 'bg-cui-ok/10 text-cui-ok' },
  fulfilling: { label: 'fulfilling', tone: 'bg-cui-warn/10 text-cui-warn' },
  shipped: { label: 'shipped', tone: 'bg-cui-warn/10 text-cui-warn' },
  delivered: { label: 'delivered', tone: 'bg-cui-ok/10 text-cui-ok' },
  cancelled: { label: 'cancelled', tone: 'bg-cui-panel text-cui-mute' },
  refunded: { label: 'refunded', tone: 'bg-cui-err/10 text-cui-err' },
};

const RENTAL_TONES: Record<Rental['status'], { label: string; tone: string }> = {
  pending_payment: { label: 'pending payment', tone: 'bg-cui-panel text-cui-body' },
  confirmed: { label: 'confirmed', tone: 'bg-cui-warn/10 text-cui-warn' },
  collected: { label: 'in use', tone: 'bg-cui-ok/10 text-cui-ok' },
  returned: { label: 'returned', tone: 'bg-cui-panel text-cui-body' },
  inspecting: { label: 'inspecting', tone: 'bg-cui-warn/10 text-cui-warn' },
  completed: { label: 'completed', tone: 'bg-cui-ok/10 text-cui-ok' },
  damage_claimed: { label: 'damage claim', tone: 'bg-cui-err/10 text-cui-err' },
  disputed: { label: 'disputed', tone: 'bg-cui-err/10 text-cui-err' },
  overdue: { label: 'overdue', tone: 'bg-cui-err text-white' },
  cancelled: { label: 'cancelled', tone: 'bg-cui-panel text-cui-mute' },
};

const TAILORING_ACTIVE = new Set<Order['status']>(['active', 'disputed']);
const SHOP_ACTIVE = new Set<MarketplaceOrder['status']>([
  'pending_payment',
  'paid',
  'fulfilling',
  'shipped',
]);
const RENTAL_ACTIVE = new Set<Rental['status']>([
  'pending_payment',
  'confirmed',
  'collected',
  'returned',
  'inspecting',
  'damage_claimed',
  'disputed',
  'overdue',
]);

// Lifecycle-bucket mappers per kind. The profile-page "My orders"
// strip routes to /client/orders?status=<key>, which filters the
// list down to one of these buckets. A row falls into exactly one
// bucket so the filtered counts add up cleanly.
function tailoringStage(s: Order['status'], currentStage?: MilestoneStage): Stage {
  if (s === 'disputed') return 'disputed';
  if (s === 'cancelled') return 'closed';
  if (s === 'completed') {
    // `completed` covers both "just delivered, awaiting review" and
    // "review submitted". Without a backend flag we can't tell them
    // apart, so the completed bucket counts as both `delivered` and
    // `to-review` — the strip's `toReviewCount` will overshoot in
    // mixed cases but the filtered view stays correct because each
    // row still gets exactly one bucket. We bias to `to-review`
    // here so the explicit "to review" filter is non-empty.
    return currentStage === 'review-rating' ? 'to-review' : 'delivered';
  }
  return 'in-progress';
}
function shopStage(s: MarketplaceOrder['status']): Stage {
  if (s === 'cancelled' || s === 'refunded') return 'closed';
  if (s === 'delivered') return 'delivered';
  return 'in-progress';
}
function rentalStage(s: Rental['status']): Stage {
  if (s === 'disputed' || s === 'damage_claimed') return 'disputed';
  if (s === 'cancelled') return 'closed';
  if (s === 'completed' || s === 'returned') return 'delivered';
  return 'in-progress';
}

function summariseShopLines(o: MarketplaceOrder): string {
  const first = o.lines[0]?.name ?? 'Order';
  const extra = o.lines.length - 1;
  return extra > 0 ? `${first} +${extra} more` : first;
}

function shopThumb(o: MarketplaceOrder): string | undefined {
  // Marketplace order lines don't carry imageUrl on the server today;
  // fall back to a deterministic generated image keyed off the listing id.
  const listingId = o.lines[0]?.listableId;
  if (!listingId) return undefined;
  return marketImageFor({ id: listingId, kind: 'ready-made' });
}

// ─── Design stub ────────────────────────────────────────────────────────
// One in-flight tailoring order injected client-side so the milestone
// tracker + active-tailoring row layout has something to render while
// the backend has no real orders for the demo account. Tap-through
// routes to `/client/orders/${stub.id}` which 404s gracefully — the
// stub is purely a list-design fixture and can be removed by deleting
// `STUB_ACTIVE_ORDER` + the spread below once real orders flow.
const STUB_STARTED_AT = new Date(Date.now() - 5 * 86_400_000).toISOString();
function isoAgo(days: number): string {
  return new Date(Date.now() - days * 86_400_000).toISOString();
}
const STUB_MILESTONES: Milestone[] = [
  {
    stage: 'request-accepted',
    label: 'Request accepted',
    reachedAt: isoAgo(5),
    note: 'Tunde Designs accepted your sew request.',
  },
  {
    stage: 'fabric-received',
    label: 'Fabric received',
    reachedAt: isoAgo(4),
    note: 'Aso-oke arrived in studio; colour-matched to swatch.',
  },
  {
    stage: 'cutting-started',
    label: 'Cutting started',
    reachedAt: isoAgo(2),
  },
  { stage: 'sewing-in-progress', label: 'Sewing in progress' },
  { stage: 'delivered', label: 'Delivered' },
  { stage: 'review-rating', label: 'Review' },
];
const STUB_ACTIVE_ORDER: Order = {
  id: 'stub-order-1',
  fashionId: 'ITT-O-DEMO01' as FashionId,
  sewRequestId: 'stub-post-1',
  clientId: 'demo-client',
  providerId: 'demo-tailor-1',
  providerName: 'Tunde Designs',
  tailorAvatarInitials: 'TD',
  title: 'Burgundy Senator Suit',
  price: 85_000,
  status: 'active',
  currentStage: 'cutting-started',
  milestones: STUB_MILESTONES,
  startedAt: STUB_STARTED_AT,
  etaDays: 7,
  promisedDate: new Date(Date.now() + 7 * 86_400_000).toISOString().slice(0, 10),
};

const tailoringRows = computed<OrderRow[]>(() => {
  const items = [...(tailoringRes.value?.data ?? []), STUB_ACTIVE_ORDER];
  return items.map((o) => ({
    id: o.id,
    displayId: o.fashionId,
    kind: 'tailoring',
    title: o.title,
    subtitle: o.providerName,
    // Tailoring orders don't carry a hero image; use a deterministic
    // design-shaped seed so each row gets a unique-looking thumb.
    imageUrl: designImageFor({ id: o.id }),
    swatch: 'linear-gradient(135deg, #faf5ee, #d4c8b0)',
    status: TAILORING_TONES[o.status],
    price: o.price,
    createdAt: o.startedAt,
    isActive: TAILORING_ACTIVE.has(o.status),
    stage: tailoringStage(o.status, o.currentStage),
    href: `/client/orders/${o.id}`,
    milestones: o.milestones,
    currentStage: o.currentStage,
  }));
});

const shopRows = computed<OrderRow[]>(() => {
  const items = (shopRes.value?.data ?? []) as MarketplaceOrder[];
  return items.map((o) => ({
    id: o.id,
    // Marketplace orders don't carry a fashionId today — synthesise a
    // short display code from the order id so the row still surfaces a
    // searchable identifier. BACKEND_TODO: ship a human-readable
    // `orderCode` on `MarketplaceOrder` (e.g. `ITT-P-XXXXXX`).
    displayId: `#${o.id.slice(-6).toUpperCase()}`,
    kind: 'shop',
    title: summariseShopLines(o),
    subtitle: `${o.lines.length} item${o.lines.length === 1 ? '' : 's'}`,
    imageUrl: shopThumb(o),
    swatch: 'linear-gradient(135deg, #f8fafc, #e2e8f0)',
    status: SHOP_TONES[o.status] ?? { label: o.status, tone: 'bg-cui-panel text-cui-body' },
    price: o.total,
    createdAt: o.createdAt ?? new Date().toISOString(),
    isActive: SHOP_ACTIVE.has(o.status),
    stage: shopStage(o.status),
    href: `/purchases/${o.id}`,
  }));
});

const rentalRows = computed<OrderRow[]>(() => {
  return (myRentals.value ?? []).map((r) => {
    const days = daysBetween(r.startDate, r.endDate);
    return {
      id: r.id,
      displayId: r.fashionId,
      kind: 'rental',
      title: r.itemSnapshot.name,
      subtitle: `${days} day${days === 1 ? '' : 's'} · ${r.startDate} → ${r.endDate}`,
      imageUrl: r.itemSnapshot.imageUrl,
      swatch: r.itemSnapshot.swatch,
      status: RENTAL_TONES[r.status] ?? { label: r.status, tone: 'bg-cui-panel text-cui-body' },
      price: r.total,
      createdAt: r.createdAt,
      isActive: RENTAL_ACTIVE.has(r.status),
      stage: rentalStage(r.status),
      href: `/client/rentals/${r.id}`,
    };
  });
});

// ─── Tabs + search + grouping ──────────────────────────────────────────
const tab = ref<TabKey>('all');
const search = ref('');
const route = useRoute();
const router = useRouter();

// URL-driven stage filter, sourced from `?status=`. The profile
// page's "My orders" strip links here with a specific bucket
// (in-progress / delivered / to-review / disputed); we honour it,
// let the user clear it via a chip in the header, and keep the
// URL as the source of truth so a refresh preserves the view.
const STAGE_LABELS_UI: Record<Stage, string> = {
  'in-progress': 'In progress',
  delivered: 'Delivered',
  'to-review': 'To review',
  disputed: 'Disputed',
  closed: 'Closed',
};
const stageFilter = ref<Stage | null>(readStage(route.query.status));
function readStage(v: unknown): Stage | null {
  return v === 'in-progress' || v === 'delivered' || v === 'to-review' || v === 'disputed' || v === 'closed'
    ? v
    : null;
}
watch(
  () => route.query.status,
  (next) => {
    stageFilter.value = readStage(next);
  },
);
function clearStageFilter() {
  const q = { ...route.query };
  delete q.status;
  void router.replace({ query: q });
}

const all = computed(() =>
  [...tailoringRows.value, ...shopRows.value, ...rentalRows.value].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  ),
);

const visibleByTab = computed(() => {
  if (tab.value === 'all') return all.value;
  if (tab.value === 'tailoring') return tailoringRows.value;
  if (tab.value === 'shop') return shopRows.value;
  return rentalRows.value;
});

const visibleByStage = computed(() => {
  if (!stageFilter.value) return visibleByTab.value;
  return visibleByTab.value.filter((r) => r.stage === stageFilter.value);
});

// Search filter — matches against the displayed name (title), the
// seller / metadata line (subtitle), and the visible ID (displayId).
// Case-insensitive substring match — keeps it cheap for the 50-row
// scale and works for partials like "ITT-O" or the last few hex of an
// order code.
const visible = computed(() => {
  const q = search.value.trim().toLowerCase();
  if (!q) return visibleByStage.value;
  return visibleByStage.value.filter((r) =>
    [r.title, r.subtitle, r.displayId].some((s) => s.toLowerCase().includes(q)),
  );
});

const active = computed(() => visible.value.filter((r) => r.isActive));
const completed = computed(() => visible.value.filter((r) => !r.isActive));

const counts = computed(() => ({
  all: all.value.length,
  tailoring: tailoringRows.value.length,
  shop: shopRows.value.length,
  rental: rentalRows.value.length,
}));

// Stats strip — derived from `visible` so it tracks the active tab.
const stats = computed(() => ({
  active: active.value.length,
  completed: completed.value.length,
  total: visible.value.reduce((sum, r) => sum + r.price, 0),
}));

const isEmpty = computed(() => !loading.value && !active.value.length && !completed.value.length);

const TABS: { key: TabKey; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'tailoring', label: 'Tailoring' },
  { key: 'shop', label: 'Shop' },
  { key: 'rental', label: 'Rentals' },
];
</script>

<template>
  <!-- Header + search + tab strip share one sticky white surface so
       they pin together (two stacked sticky elements composite a faint
       seam where they meet). Same idiom as the home page's search +
       tabs. -->
  <div class="sticky top-0 z-30 bg-white">
    <header
      class="px-5 pb-2 flex items-center gap-3"
      style="padding-top: max(0.75rem, env(safe-area-inset-top))"
    >
      <BackButton fallback="/client" />
      <h1 class="text-lg font-bold text-cui-ink">My orders</h1>
    </header>

    <!-- Search — matches against title (item name), subtitle (seller /
         metadata), and the visible ID. Always-on; the user lands here
         specifically to find something, so a hidden affordance would
         waste a tap. Magnifier sits on the right; swaps for a clear-X
         while the input has text. -->
    <div class="px-5 pb-2">
      <div
        class="flex items-center gap-2 border border-cui-line rounded-[14px] px-3.5 py-2 focus-within:border-cui-accent transition-colors"
      >
        <input
          v-model="search"
          type="search"
          placeholder="Search by ID or name…"
          class="flex-1 min-w-0 bg-transparent text-xs text-cui-ink placeholder:text-cui-mute focus:outline-none"
        />
        <button
          v-if="search"
          type="button"
          class="text-cui-mute hover:text-cui-ink shrink-0 transition-colors"
          aria-label="Clear search"
          @click="search = ''"
        >
          <IconX :size="14" />
        </button>
        <IconSearch v-else :size="14" class="text-cui-mute shrink-0" />
      </div>
    </div>

    <nav aria-label="Order kind" class="flex gap-5 px-5 pt-1 pb-2 overflow-x-auto no-scrollbar">
      <button
        v-for="t in TABS"
        :key="t.key"
        type="button"
        :class="[
          'shrink-0 whitespace-nowrap text-sm font-semibold transition-colors',
          tab === t.key ? 'text-cui-ink' : 'text-cui-mute hover:text-cui-body',
        ]"
        @click="tab = t.key"
      >
        {{ t.label }}
        <span
          v-if="counts[t.key === 'all' ? 'all' : (t.key as 'tailoring' | 'shop' | 'rental')]"
          class="text-[10px] ml-1 opacity-70"
        >
          {{ counts[t.key === 'all' ? 'all' : (t.key as 'tailoring' | 'shop' | 'rental')] }}
        </span>
      </button>
    </nav>

    <!-- Stage filter chip. Only surfaces when a `?status=` came in
         from the profile-page order strip. Makes the narrowed view
         obvious (so the user isn't confused by an unexpectedly
         short list) and one tap clears it. -->
    <div v-if="stageFilter" class="px-5 pb-2 flex items-center gap-2">
      <span class="text-xs text-cui-mute">Showing</span>
      <button
        type="button"
        class="inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 rounded-full bg-cui-accent text-white text-xs font-medium"
        @click="clearStageFilter"
      >
        {{ STAGE_LABELS_UI[stageFilter] }}
        <span class="w-4 h-4 grid place-items-center rounded-full bg-white/15">
          <IconX :size="10" />
        </span>
      </button>
    </div>
  </div>

  <!-- Stats strip. Compact, no banner. Counts reflect the active tab so
       switching from All → Tailoring updates them in lockstep. -->
  <section
    class="bg-white px-5 py-3 flex items-baseline justify-between gap-4 border-b border-cui-line"
  >
    <div class="text-xs text-cui-mute">
      <span class="font-bold text-cui-ink tabular-nums">{{ stats.active }}</span>
      <span class="ml-1">active</span>
      <span class="mx-2">·</span>
      <span class="font-bold text-cui-ink tabular-nums">{{ stats.completed }}</span>
      <span class="ml-1">completed</span>
    </div>
    <div class="text-xs text-cui-mute">
      <span>spent</span>
      <span class="font-bold text-cui-ink tabular-nums ml-1">
        {{ formatNaira(stats.total, { compact: true }) }}
      </span>
    </div>
  </section>

  <!-- Loading skeletons match real-row geometry so the layout doesn't
       reflow when data lands. -->
  <section v-if="loading" class="bg-white">
    <div
      v-for="i in 4"
      :key="`sk-${i}`"
      class="flex items-center gap-3 px-5 py-3 border-b border-cui-line/60"
    >
      <AppSkeleton w="w-14" h="h-14" rounded="lg" />
      <div class="flex-1 min-w-0">
        <AppSkeleton w="w-3/4" h="h-3.5" />
        <AppSkeleton w="w-1/2" h="h-2.5" class="mt-1.5" />
        <AppSkeleton w="w-1/3" h="h-2" class="mt-1.5" />
      </div>
      <div class="flex flex-col items-end gap-1.5">
        <AppSkeleton w="w-16" h="h-3.5" rounded="md" />
        <AppSkeleton w="w-12" h="h-3" />
      </div>
    </div>
  </section>

  <AppEmptyState
    v-else-if="isEmpty && search.trim()"
    icon="orders"
    title="No matches"
    :body="`Nothing in your ${tab === 'all' ? 'orders' : tab + ' orders'} matches “${search.trim()}”. Try a shorter query or clear the filter.`"
  />
  <AppEmptyState
    v-else-if="isEmpty"
    icon="orders"
    :title="
      tab === 'tailoring'
        ? 'No tailoring orders yet'
        : tab === 'shop'
          ? 'No shop purchases yet'
          : tab === 'rental'
            ? 'No rentals yet'
            : 'No orders yet'
    "
    :body="
      tab === 'tailoring'
        ? 'Once a tailor accepts a sew request — whether you posted publicly or sent it direct — the order shows up here.'
        : tab === 'shop'
          ? 'Items you buy from the marketplace show up here.'
          : tab === 'rental'
            ? 'Booked rentals appear here once you confirm a window.'
            : 'Tailoring jobs, marketplace purchases, and rentals all live here.'
    "
  />

  <template v-else>
    <section v-if="active.length" class="bg-white">
      <h2 class="px-5 pt-4 pb-2 text-xs font-medium text-cui-mute">Active</h2>
      <RouterLink
        v-for="r in active"
        :key="r.id"
        :to="r.href"
        class="block px-5 py-3 hover:bg-cui-panel transition-colors border-b border-cui-line/60"
      >
        <div class="flex items-center gap-3">
          <div class="w-14 h-14 rounded-lg bg-cui-panel overflow-hidden relative shrink-0">
            <div class="absolute inset-0" :style="{ background: r.swatch }" />
            <img
              v-if="r.imageUrl"
              :src="r.imageUrl"
              :alt="r.title"
              loading="lazy"
              class="absolute inset-0 w-full h-full object-cover"
            />
          </div>
          <div class="flex-1 min-w-0">
            <div class="text-sm font-bold text-cui-ink truncate">{{ r.title }}</div>
            <div class="text-xs text-cui-mute truncate mt-0.5">
              <span :class="['font-bold tracking-wider mr-1', KIND_TONES[r.kind]]">
                {{ KIND_LABELS[r.kind] }}
              </span>
              <span class="text-cui-mute">· {{ r.subtitle }}</span>
            </div>
            <div class="text-xs text-cui-mute mt-1 tabular-nums">
              <span class="font-semibold tracking-wide">{{ r.displayId }}</span>
              <span class="mx-1">·</span>
              <span>{{ formatTimeAgo(r.createdAt) }}</span>
            </div>
          </div>
          <div class="flex flex-col items-end gap-1 shrink-0">
            <span
              :class="[
                'text-[10px] leading-4 font-medium px-2 py-0.5 rounded-md tracking-wide uppercase',
                r.status.tone,
              ]"
            >
              {{ r.status.label }}
            </span>
            <span class="text-xs font-bold text-cui-ink tabular-nums">
              {{ formatNaira(r.price) }}
            </span>
          </div>
        </div>
        <!-- Tailoring stage hint. Just signals the active milestone —
             the full vertical timeline lives on the detail page, so
             the row only needs to say "where are we?" in one line. -->
        <div
          v-if="r.kind === 'tailoring' && r.currentStage"
          class="mt-2 flex items-center gap-1.5 text-xs"
        >
          <span class="w-1.5 h-1.5 rounded-full bg-cui-accent shrink-0" />
          <span class="font-semibold text-cui-body">{{ stageLabel(r.currentStage) }}</span>
        </div>
      </RouterLink>
    </section>

    <section v-if="completed.length" class="bg-white">
      <h2 class="px-5 pt-4 pb-2 text-xs font-medium text-cui-mute">Completed</h2>
      <RouterLink
        v-for="r in completed"
        :key="r.id"
        :to="r.href"
        class="block px-5 py-3 hover:bg-cui-panel transition-colors border-b border-cui-line/60"
      >
        <div class="flex items-center gap-3">
          <div class="w-14 h-14 rounded-lg bg-cui-panel overflow-hidden relative shrink-0">
            <div class="absolute inset-0" :style="{ background: r.swatch }" />
            <img
              v-if="r.imageUrl"
              :src="r.imageUrl"
              :alt="r.title"
              loading="lazy"
              class="absolute inset-0 w-full h-full object-cover"
            />
          </div>
          <div class="flex-1 min-w-0">
            <div class="text-sm font-bold text-cui-ink truncate">{{ r.title }}</div>
            <div class="text-xs text-cui-mute truncate mt-0.5">
              <span :class="['font-bold tracking-wider mr-1', KIND_TONES[r.kind]]">
                {{ KIND_LABELS[r.kind] }}
              </span>
              <span class="text-cui-mute">· {{ r.subtitle }}</span>
            </div>
            <div class="text-xs text-cui-mute mt-1 tabular-nums">
              <span class="font-semibold tracking-wide">{{ r.displayId }}</span>
              <span class="mx-1">·</span>
              <span>{{ formatTimeAgo(r.createdAt) }}</span>
            </div>
          </div>
          <div class="flex flex-col items-end gap-1 shrink-0">
            <span
              :class="[
                'text-[10px] leading-4 font-medium px-2 py-0.5 rounded-md tracking-wide uppercase',
                r.status.tone,
              ]"
            >
              {{ r.status.label }}
            </span>
            <span class="text-xs font-bold text-cui-ink tabular-nums">
              {{ formatNaira(r.price) }}
            </span>
          </div>
        </div>
        <div v-if="r.kind === 'tailoring' && r.milestones && r.currentStage" class="mt-3">
          <MilestoneTracker :milestones="r.milestones" :current-stage="r.currentStage" compact />
        </div>
      </RouterLink>
    </section>
  </template>
</template>
