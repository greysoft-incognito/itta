<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { RouterLink, useRouter, useRoute } from 'vue-router';
import BackButton from '@/components/layout/BackButton.vue';
import TailorCard from '@/components/domain/TailorCard.vue';
import DesignCard from '@/components/domain/DesignCard.vue';
import ProductCard from '@/components/domain/ProductCard.vue';
import AppAvatar from '@/components/ui/AppAvatar.vue';
import TailorCardSkeleton from '@/components/skeletons/TailorCardSkeleton.vue';
import DesignCardSkeleton from '@/components/skeletons/DesignCardSkeleton.vue';
import FabricCardSkeleton from '@/components/skeletons/FabricCardSkeleton.vue';
import SewPostCardSkeleton from '@/components/skeletons/SewPostCardSkeleton.vue';
import { SEARCH_TYPES, searchApi } from '@/services/api/search';
import type { SearchResults, SearchType } from '@/services/api/search';
import { resolveFashionIdTarget } from '@/services/api/fashion-id';
import { isFashionId, parseFashionId } from '@/utils/fashion-id';
import { useAuthStore } from '@/stores/auth';
import type { Client, Seller } from '@/types/domain';

const router = useRouter();
const route = useRoute();
const auth = useAuthStore();

// Designs, products and posts are narrowed server-side to the Client's
// content preference; unisex items always show.
const gender = computed(() => {
  const pref = (auth.user as Client | null)?.contentGender;
  return pref === 'female' || pref === 'male' ? pref : undefined;
});

const PAGE_SIZE = 10;
const PREVIEW_SIZE = 4;
const LABELS: Record<SearchType, string> = {
  tailors: 'Tailors',
  sellers: 'Sellers',
  clients: 'Clients',
  designs: 'Designs',
  products: 'Products',
  posts: 'Sew posts',
};

const query = ref((route.query.q as string) || '');
const tab = ref<'all' | SearchType>('all');
const loading = ref(false);
const loadingMore = ref(false);

type Groups = {
  [K in SearchType]: { items: NonNullable<SearchResults[K]>['data']; total: number; page: number };
};
const groups = ref<Groups>(emptyGroups());

// Set when the query IS a valid Fashion ID but nothing resolved to it,
// drives the "no match for this ID" banner above the text results.
const idNoMatch = ref<string | null>(null);

function emptyGroups(): Groups {
  return Object.fromEntries(
    SEARCH_TYPES.map((type) => [type, { items: [], total: 0, page: 0 }]),
  ) as unknown as Groups;
}

// Each reload bumps this so a slower, older response can't overwrite a newer one.
let requestSeq = 0;

async function reload() {
  const seq = ++requestSeq;
  const term = query.value.trim();

  idNoMatch.value = null;
  if (!term) {
    groups.value = emptyGroups();
    loading.value = false;
    return;
  }
  loading.value = true;

  // A valid ITT-… query routes straight to the thing it names; see
  // resolveFashionIdTarget for which kinds it covers.
  if (isFashionId(term)) {
    const parsed = parseFashionId(term)!;
    const target = await resolveFashionIdTarget(parsed.id);
    if (seq !== requestSeq) return;
    if (target) {
      await router.replace(target);
      loading.value = false;
      return;
    }
    idNoMatch.value = parsed.id;
  }

  try {
    const results = await searchApi.query({ q: term, perPage: PAGE_SIZE, gender: gender.value });
    if (seq !== requestSeq) return;

    const next = emptyGroups();
    for (const type of SEARCH_TYPES) {
      const group = results[type];
      if (group)
        Object.assign(next[type], {
          items: group.data,
          total: Number(group.meta?.total ?? 0),
          page: 1,
        });
    }
    groups.value = next;
  } catch {
    if (seq === requestSeq) groups.value = emptyGroups();
  } finally {
    if (seq === requestSeq) loading.value = false;
  }
}

async function loadMore(type: SearchType) {
  const group = groups.value[type];
  if (loadingMore.value || group.items.length >= group.total) return;

  loadingMore.value = true;
  const seq = requestSeq;
  try {
    const results = await searchApi.query({
      q: query.value.trim(),
      types: [type],
      page: group.page + 1,
      perPage: PAGE_SIZE,
      gender: gender.value,
    });
    const page = results[type];
    if (seq !== requestSeq || !page) return;

    group.items = [...group.items, ...page.data] as typeof group.items;
    group.total = Number(page.meta?.total ?? group.total);
    group.page += 1;
  } finally {
    loadingMore.value = false;
  }
}

// Typing fires one request once the user pauses, not one per keystroke.
let debounce: ReturnType<typeof setTimeout> | undefined;
watch([query, gender], () => {
  clearTimeout(debounce);
  debounce = setTimeout(() => void reload(), 250);
});
onMounted(reload);
onBeforeUnmount(() => clearTimeout(debounce));

const totalMatches = computed(() =>
  SEARCH_TYPES.reduce((sum, type) => sum + groups.value[type].total, 0),
);

// The "All" view shows a short preview of every type that matched; a type
// tab shows that type's full, pageable list.
const sections = computed<SearchType[]>(() =>
  tab.value === 'all' ? SEARCH_TYPES.filter((type) => groups.value[type].total > 0) : [tab.value],
);

function itemsOf<K extends SearchType>(type: K): Groups[K]['items'] {
  const items = groups.value[type].items;
  return (tab.value === 'all' ? items.slice(0, PREVIEW_SIZE) : items) as Groups[K]['items'];
}

function profilesOf(type: 'sellers' | 'clients'): (Seller | Client)[] {
  return itemsOf(type);
}

const tabs = computed(() => [
  { key: 'all' as const, label: 'All', badge: totalMatches.value },
  ...SEARCH_TYPES.map((type) => ({
    key: type,
    label: LABELS[type],
    badge: groups.value[type].total,
  })),
]);

function sellerName(seller: Seller) {
  return seller.businessName || seller.name;
}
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

    <!-- Type filter. Scrolls sideways so every type fits on a phone. -->
    <div
      v-if="query.trim()"
      class="flex gap-2 overflow-x-auto no-scrollbar -mx-5 px-5 mt-3"
      role="tablist"
    >
      <button
        v-for="t in tabs"
        :key="t.key"
        type="button"
        role="tab"
        :aria-selected="tab === t.key"
        :class="[
          'shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors',
          tab === t.key
            ? 'bg-cui-ink text-white'
            : 'bg-cui-panel text-cui-body hover:bg-cui-line/60',
        ]"
        @click="tab = t.key"
      >
        {{ t.label }}
        <span v-if="!loading" class="font-medium opacity-70">{{ t.badge }}</span>
      </button>
    </div>
  </section>

  <!-- ID no-match banner: the query IS a valid Fashion ID but nothing
       resolved to it, say so plainly instead of letting the user infer
       it from empty text results. -->
  <section
    v-if="idNoMatch"
    class="px-5 py-3 bg-cui-warn/10 border-y border-cui-warn/25 text-xs text-cui-body leading-relaxed"
  >
    Nothing on Itta matches
    <span class="font-bold tabular-nums text-cui-ink">{{ idNoMatch }}</span
    >. Double-check the code with whoever shared it, regular results below.
  </section>

  <div v-if="!query.trim()" class="text-center text-cui-mute text-sm py-16 px-6">
    Start typing to search tailors, sellers, clients, designs, products and sew posts.
  </div>

  <!-- Skeletons match the cards of the view being loaded. -->
  <template v-else-if="loading">
    <section v-if="tab === 'posts'" class="px-5 py-4 grid gap-2.5 bg-white">
      <SewPostCardSkeleton v-for="i in 3" :key="`sk-p-${i}`" />
    </section>
    <section v-else class="px-5 py-4 bg-white grid grid-cols-2 gap-3">
      <template v-if="tab === 'designs'">
        <DesignCardSkeleton v-for="i in 4" :key="`sk-d-${i}`" class="!w-full !h-[260px]" />
      </template>
      <template v-else-if="tab === 'products'">
        <FabricCardSkeleton v-for="i in 4" :key="`sk-f-${i}`" />
      </template>
      <template v-else>
        <TailorCardSkeleton v-for="i in 4" :key="`sk-t-${i}`" class="!w-full" />
      </template>
    </section>
  </template>

  <div
    v-else-if="!sections.length || !groups[sections[0]].total"
    class="text-center text-cui-mute text-sm py-16 px-6"
  >
    Nothing matches “{{ query.trim() }}”.
  </div>

  <template v-else>
    <section v-for="type in sections" :key="type" class="px-5 py-4 bg-white">
      <header v-if="tab === 'all'" class="flex items-center justify-between mb-3">
        <h2 class="text-sm font-bold text-cui-ink">
          {{ LABELS[type] }}
          <span class="font-medium text-cui-mute">{{ groups[type].total }}</span>
        </h2>
        <button
          v-if="groups[type].total > PREVIEW_SIZE"
          type="button"
          class="text-xs font-semibold text-cui-accent-deep"
          @click="tab = type"
        >
          See all
        </button>
      </header>

      <div v-if="type === 'tailors'" class="grid grid-cols-2 gap-3">
        <TailorCard
          v-for="t in itemsOf('tailors')"
          :key="t.id"
          :tailor="t"
          class="!w-full"
          @click="router.push(`/tailors/${t.id}`)"
        />
      </div>

      <div v-else-if="type === 'sellers' || type === 'clients'" class="grid gap-2">
        <RouterLink
          v-for="p in profilesOf(type)"
          :key="p.id"
          :to="type === 'sellers' ? `/sellers/${p.id}` : `/clients/${p.id}`"
          class="flex items-center gap-3 border border-cui-line rounded-card p-3 hover:border-cui-accent transition-colors"
        >
          <AppAvatar
            :name="type === 'sellers' ? sellerName(p as Seller) : p.name"
            :src="p.avatarUrl"
            shape="circle"
          />
          <span class="min-w-0 flex-1">
            <span class="block text-sm font-bold text-cui-ink truncate">
              {{ type === 'sellers' ? sellerName(p as Seller) : p.name }}
            </span>
            <span v-if="p.location" class="block text-xs text-cui-mute truncate">
              {{ p.location }}
            </span>
          </span>
        </RouterLink>
      </div>

      <div v-else-if="type === 'designs'" class="grid grid-cols-2 gap-3">
        <div
          v-for="d in itemsOf('designs')"
          :key="d.id"
          class="cursor-pointer"
          @click="router.push(`/designs/${d.id}`)"
        >
          <DesignCard :design="d" class="!w-full !h-[260px]" />
        </div>
      </div>

      <div v-else-if="type === 'products'" class="grid grid-cols-2 gap-3">
        <ProductCard v-for="p in itemsOf('products')" :key="p.id" :product="p" />
      </div>

      <div v-else class="grid gap-2.5">
        <article
          v-for="p in itemsOf('posts')"
          :key="p.id"
          class="bg-white border border-cui-line rounded-card p-3.5 cursor-pointer hover:border-cui-accent transition-colors"
          @click="router.push(`/client/posts/${p.id}`)"
        >
          <div class="text-sm font-bold text-cui-ink truncate">{{ p.clientName }}</div>
          <p class="text-xs text-cui-body leading-relaxed mt-1 line-clamp-2">{{ p.body }}</p>
        </article>
      </div>

      <button
        v-if="tab !== 'all' && groups[type].items.length < groups[type].total"
        type="button"
        class="w-full mt-4 py-2.5 rounded-full bg-cui-panel text-xs font-semibold text-cui-body disabled:opacity-50"
        :disabled="loadingMore"
        @click="loadMore(type)"
      >
        {{ loadingMore ? 'Loading…' : 'Show more' }}
      </button>
    </section>
  </template>
</template>
