<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import BackButton from '@/components/layout/BackButton.vue';
import TailorCard from '@/components/domain/TailorCard.vue';
import DesignCard from '@/components/domain/DesignCard.vue';
import AppTabs from '@/components/ui/AppTabs.vue';
import TailorCardSkeleton from '@/components/skeletons/TailorCardSkeleton.vue';
import DesignCardSkeleton from '@/components/skeletons/DesignCardSkeleton.vue';
import FabricCardSkeleton from '@/components/skeletons/FabricCardSkeleton.vue';
import SewPostCardSkeleton from '@/components/skeletons/SewPostCardSkeleton.vue';
import { tailorsApi } from '@/services/api/tailors';
import { designsApi } from '@/services/api/designs';
import { fabricsApi } from '@/services/api/fabrics';
import { sewPostsApi } from '@/services/api/sew-posts';
import { ordersApi } from '@/services/api/orders';
import { rentalsApi } from '@/services/api/rentals';
import { resolveFashionIdRoute } from '@/services/api/fashion-id';
import { isFashionId, parseFashionId } from '@/utils/fashion-id';
import { formatNaira } from '@/utils/format';
import { filterByContentPref } from '@/utils/content-pref';
import { useAuthStore } from '@/stores/auth';
import type { Client, Tailor, Design, Fabric, SewPost } from '@/types/domain';

const router = useRouter();
const route = useRoute();
const auth = useAuthStore();

const contentPref = computed(() => (auth.user as Client | null)?.contentGender ?? 'all');

const query = ref((route.query.q as string) || '');
const tab = ref<'tailors' | 'designs' | 'fabrics' | 'posts'>('tailors');
const loading = ref(false);

const tailors = ref<Tailor[]>([]);
const designs = ref<Design[]>([]);
const fabrics = ref<Fabric[]>([]);
const posts = ref<SewPost[]>([]);

// Set when the query IS a valid Fashion ID but nothing resolved to it —
// drives the "no match for this ID" banner above the text results.
const idNoMatch = ref<string | null>(null);

async function reload() {
  if (!query.value.trim()) {
    tailors.value = [];
    designs.value = [];
    fabrics.value = [];
    posts.value = [];
    return;
  }
  loading.value = true;
  // Fashion ID short-circuit: a valid ITT-… query routes STRAIGHT to the
  // thing it names. Private kinds first (the public resolver doesn't
  // serve them): your own orders and rental bookings. Then posts (list
  // search — resolver coverage pending, BACKEND_TODO §8.t), then the
  // public resolver for every remaining kind (design, fabric, user,
  // catalog, ready-made, accessory). All matching uses the parsed
  // CANONICAL id so lowercase input works.
  idNoMatch.value = null;
  if (isFashionId(query.value)) {
    const parsed = parseFashionId(query.value)!;
    const target = await resolveIdTarget(parsed.type, parsed.id);
    if (target) {
      await router.replace(target);
      loading.value = false;
      return;
    }
    idNoMatch.value = parsed.id;
  }

  const [fa, de, fb, po] = await Promise.all([
    tailorsApi.list({ search: query.value, perPage: 20 }),
    designsApi.list({ search: query.value, perPage: 20 }),
    fabricsApi.list({ search: query.value, perPage: 20 }),
    sewPostsApi.list({ search: query.value, perPage: 20 }),
  ]);
  tailors.value = fa.data;
  // Bias designs to the Client's content preference; unisex always shows.
  designs.value = filterByContentPref(de.data, contentPref.value);
  fabrics.value = fb.data;
  posts.value = po.data;
  loading.value = false;
}

/**
 * Where does this Fashion ID live? Returns the route or null. Failures
 * at any lookup fall through to the next candidate (and ultimately to
 * the no-match banner) — an ID search should never dead-end on a toast.
 */
async function resolveIdTarget(type: string, id: string): Promise<string | null> {
  // Own sew orders (ITT-O-…) — private, match against the user's list.
  if (type === 'O') {
    const mine = await ordersApi.list({ perPage: 50 }).catch(() => null);
    const hit = mine?.data.find((o) => o.fashionId === id);
    if (hit) return `/client/orders/${hit.id}`;
    return null;
  }
  // 'R' is dual-used (rental bookings AND ready-made products): try the
  // user's own bookings first, then fall through to the public resolver.
  if (type === 'R') {
    const mine = await rentalsApi.mine().catch(() => null);
    const hit = mine?.find((r) => r.fashionId === id);
    if (hit) return `/client/rentals/${hit.id}`;
  }
  // Posts — resolver coverage pending; the searched list is the source.
  if (type === 'P') {
    const res = await sewPostsApi.list({ search: id, perPage: 50 }).catch(() => null);
    const hit = res?.data.find((p) => p.fashionId === id);
    if (hit) return `/client/posts/${hit.id}`;
    return null;
  }
  return resolveFashionIdRoute(id);
}

onMounted(reload);
watch([query, contentPref], () => {
  void reload();
});

const counts = computed(() => ({
  tailors: tailors.value.length,
  designs: designs.value.length,
  fabrics: fabrics.value.length,
  posts: posts.value.length,
}));

function goToTailor(id: string) {
  void router.push(`/tailors/${id}`);
}
function goToDesign(id: string) {
  void router.push(`/designs/${id}`);
}
function goToFabric(listingId?: string) {
  // Fabrics open via their marketplace listing, not their own (listable) id.
  if (listingId) void router.push(`/marketplace/${listingId}`);
}
function goToPost(id: string) {
  void router.push(`/client/posts/${id}`);
}

const tabs = [
  { key: 'tailors' as const, label: 'Tailors' },
  { key: 'designs' as const, label: 'Designs' },
  { key: 'fabrics' as const, label: 'Fabrics' },
  { key: 'posts' as const, label: 'Posts' },
];
</script>

<template>
  <!-- Header w/ search input -->
  <section
    class="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-cui-line px-5 pb-3"
    style="padding-top: max(0.875rem, env(safe-area-inset-top))"
  >
    <div class="flex items-center gap-3 mb-3">
      <BackButton :fallback="auth.dashboardPath()" />
      <h1 class="text-base font-bold text-cui-ink flex-1">Search</h1>
    </div>
    <div
      class="bg-white border border-cui-line rounded-[14px] px-3.5 py-2.5 flex items-center gap-2.5 focus-within:border-cui-accent transition-colors"
    >
      <svg viewBox="0 0 24 24" class="w-4 h-4 stroke-cui-mute fill-none" stroke-width="2">
        <circle cx="11" cy="11" r="8" />
        <line x1="21" y1="21" x2="16.65" y2="16.65" />
      </svg>
      <input
        v-model="query"
        type="search"
        placeholder="Search or paste a Fashion ID…"
        class="flex-1 bg-transparent text-sm text-cui-ink placeholder:text-cui-mute focus:outline-none"
        autofocus
      />
      <span
        v-if="isFashionId(query)"
        class="text-xs font-medium text-cui-accent-deep bg-cui-accent/10 px-2 py-0.5 rounded-md tracking-wide"
      >
        FASHION ID
      </span>
    </div>
  </section>

  <!-- ID no-match banner: the query IS a valid Fashion ID but nothing
       resolved to it — say so plainly instead of letting the user infer
       it from empty text results. -->
  <section
    v-if="idNoMatch"
    class="px-5 py-3 bg-cui-warn/10 border-y border-cui-warn/25 text-xs text-cui-body leading-relaxed"
  >
    Nothing on Itta matches
    <span class="font-bold tabular-nums text-cui-ink">{{ idNoMatch }}</span
    >. Double-check the code with whoever shared it — regular results below.
  </section>

  <!-- Tabs -->
  <AppTabs
    v-if="query.trim()"
    v-model="tab"
    :tabs="tabs.map((t) => ({ ...t, badge: counts[t.key] }))"
  />

  <div v-if="!query.trim()" class="text-center text-cui-mute text-sm py-16 px-6">
    Start typing to search across tailors, designs, fabrics, and sew posts.
  </div>

  <!-- Per-tab skeletons (skeletons-mandatory rule; replaces the old
       plain "Searching…" text). Geometry matches each tab's real cards. -->
  <template v-else-if="loading">
    <section v-if="tab === 'posts'" class="px-5 py-4 grid gap-2.5 bg-white">
      <SewPostCardSkeleton v-for="i in 3" :key="`sk-p-${i}`" />
    </section>
    <section v-else class="px-5 py-4 bg-white grid grid-cols-2 gap-3">
      <template v-if="tab === 'tailors'">
        <TailorCardSkeleton v-for="i in 4" :key="`sk-t-${i}`" class="!w-full" />
      </template>
      <template v-else-if="tab === 'designs'">
        <DesignCardSkeleton v-for="i in 4" :key="`sk-d-${i}`" class="!w-full !h-[260px]" />
      </template>
      <template v-else>
        <FabricCardSkeleton v-for="i in 4" :key="`sk-f-${i}`" />
      </template>
    </section>
  </template>

  <template v-else>
    <!-- Tailors -->
    <section v-if="tab === 'tailors'" class="px-5 py-4 bg-white">
      <div v-if="!tailors.length" class="text-center text-cui-mute text-sm py-8">
        No tailors match.
      </div>
      <div v-else class="grid grid-cols-2 gap-3">
        <TailorCard
          v-for="f in tailors"
          :key="f.id"
          :tailor="f"
          class="!w-full"
          @click="goToTailor(f.id)"
        />
      </div>
    </section>

    <!-- Designs -->
    <section v-if="tab === 'designs'" class="px-5 py-4 bg-white">
      <div v-if="!designs.length" class="text-center text-cui-mute text-sm py-8">
        No designs match.
      </div>
      <div v-else class="grid grid-cols-2 gap-3">
        <div v-for="d in designs" :key="d.id" class="cursor-pointer" @click="goToDesign(d.id)">
          <DesignCard :design="d" class="!w-full !h-[260px]" />
        </div>
      </div>
    </section>

    <!-- Fabrics -->
    <section v-if="tab === 'fabrics'" class="px-5 py-4 bg-white">
      <div v-if="!fabrics.length" class="text-center text-cui-mute text-sm py-8">
        No fabrics match.
      </div>
      <div v-else class="grid grid-cols-2 gap-2.5">
        <article
          v-for="f in fabrics"
          :key="f.id"
          class="bg-white border border-cui-line rounded-[18px] overflow-hidden cursor-pointer hover:border-cui-accent transition-colors"
          @click="goToFabric(f.listingId)"
        >
          <div class="h-[100px]" :style="{ background: f.swatch }" />
          <div class="px-3 py-2">
            <div class="text-xs font-bold text-cui-ink truncate">{{ f.name }}</div>
            <div class="text-xs font-semibold text-cui-ink mt-0.5">
              {{ formatNaira(f.pricePerUnit) }}
            </div>
          </div>
        </article>
      </div>
    </section>

    <!-- Posts -->
    <section v-if="tab === 'posts'" class="px-5 py-4 grid gap-2.5 bg-white">
      <div v-if="!posts.length" class="text-center text-cui-mute text-sm py-8">No posts match.</div>
      <article
        v-for="p in posts"
        :key="p.id"
        class="bg-white border border-cui-line rounded-card p-3.5 cursor-pointer hover:border-cui-accent transition-colors"
        @click="goToPost(p.id)"
      >
        <div class="text-sm font-bold text-cui-ink truncate">{{ p.clientName }}</div>
        <p class="text-xs text-cui-body leading-relaxed mt-1 line-clamp-2">{{ p.body }}</p>
      </article>
    </section>
  </template>
</template>
