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

async function reload() {
  if (!query.value.trim()) {
    tailors.value = [];
    designs.value = [];
    fabrics.value = [];
    posts.value = [];
    return;
  }
  loading.value = true;
  // Fashion ID short-circuit. Match against the parsed CANONICAL id
  // (uppercased) — the raw input may be lowercase and would never
  // string-equal the server's id. Full resolver-backed search for every
  // ID kind is the A2 queue item; this path still only short-circuits
  // designs/fabrics/posts found in the searched lists.
  if (isFashionId(query.value)) {
    const parsed = parseFashionId(query.value)!;
    if (parsed.type === 'D') {
      const d = (await designsApi.list({ search: parsed.id, perPage: 50 })).data.find(
        (x) => x.fashionId === parsed.id,
      );
      if (d) {
        await router.replace(`/designs/${d.id}`);
        loading.value = false;
        return;
      }
    }
    if (parsed.type === 'F') {
      const f = (await fabricsApi.list({ search: parsed.id, perPage: 50 })).data.find(
        (x) => x.fashionId === parsed.id,
      );
      if (f?.listingId) {
        await router.replace(`/marketplace/${f.listingId}`);
        loading.value = false;
        return;
      }
    }
    if (parsed.type === 'P') {
      const p = (await sewPostsApi.list({ search: parsed.id, perPage: 50 })).data.find(
        (x) => x.fashionId === parsed.id,
      );
      if (p) {
        await router.replace(`/client/posts/${p.id}`);
        loading.value = false;
        return;
      }
    }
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
