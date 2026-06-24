<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import BackButton from '@/components/layout/BackButton.vue';
import CreatorCard from '@/components/domain/CreatorCard.vue';
import DesignCard from '@/components/domain/DesignCard.vue';
import AppTabs from '@/components/ui/AppTabs.vue';
import { creatorsApi } from '@/services/api/creators';
import { designsApi } from '@/services/api/designs';
import { fabricsApi } from '@/services/api/fabrics';
import { sewPostsApi } from '@/services/api/sew-posts';
import { isFashionId, parseFashionId } from '@/utils/fashion-id';
import { formatNaira } from '@/utils/format';
import { filterByContentPref } from '@/utils/content-pref';
import { useAuthStore } from '@/stores/auth';
import type { Client, Creator, Design, Fabric, SewPost } from '@/types/domain';

const router = useRouter();
const route = useRoute();
const auth = useAuthStore();

const contentPref = computed(() => (auth.user as Client | null)?.contentGender ?? 'all');

const query = ref((route.query.q as string) || '');
const tab = ref<'creators' | 'designs' | 'fabrics' | 'posts'>('creators');
const loading = ref(false);

const creators = ref<Creator[]>([]);
const designs = ref<Design[]>([]);
const fabrics = ref<Fabric[]>([]);
const posts = ref<SewPost[]>([]);

async function reload() {
  if (!query.value.trim()) {
    creators.value = [];
    designs.value = [];
    fabrics.value = [];
    posts.value = [];
    return;
  }
  loading.value = true;
  // Fashion ID short-circuit
  if (isFashionId(query.value)) {
    const parsed = parseFashionId(query.value)!;
    if (parsed.type === 'D') {
      const d = (await designsApi.list({ search: query.value, perPage: 50 })).data.find(
        (x) => x.fashionId === query.value.trim(),
      );
      if (d) {
        await router.replace(`/designs/${d.id}`);
        loading.value = false;
        return;
      }
    }
    if (parsed.type === 'F') {
      const f = (await fabricsApi.list({ search: query.value, perPage: 50 })).data.find(
        (x) => x.fashionId === query.value.trim(),
      );
      if (f?.listingId) {
        await router.replace(`/marketplace/${f.listingId}`);
        loading.value = false;
        return;
      }
    }
    if (parsed.type === 'P') {
      const p = (await sewPostsApi.list({ search: query.value, perPage: 50 })).data.find(
        (x) => x.fashionId === query.value.trim(),
      );
      if (p) {
        await router.replace(`/client/posts/${p.id}`);
        loading.value = false;
        return;
      }
    }
  }

  const [fa, de, fb, po] = await Promise.all([
    creatorsApi.list({ search: query.value, perPage: 20 }),
    designsApi.list({ search: query.value, perPage: 20 }),
    fabricsApi.list({ search: query.value, perPage: 20 }),
    sewPostsApi.list({ search: query.value, perPage: 20 }),
  ]);
  creators.value = fa.data;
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
  creators: creators.value.length,
  designs: designs.value.length,
  fabrics: fabrics.value.length,
  posts: posts.value.length,
}));

function goToCreator(id: string) {
  void router.push(`/creators/${id}`);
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
  { key: 'creators' as const, label: 'Creators' },
  { key: 'designs' as const, label: 'Designs' },
  { key: 'fabrics' as const, label: 'Fabrics' },
  { key: 'posts' as const, label: 'Posts' },
];
</script>

<template>
  <!-- Header w/ search input -->
  <section
    class="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-line px-5 pt-3.5 pb-3"
  >
    <div class="flex items-center gap-3 mb-3">
      <BackButton fallback="/client" />
      <h1 class="text-base font-bold text-ink-1 flex-1">Search</h1>
    </div>
    <div
      class="bg-white border-[1.5px] border-line rounded-[14px] px-3.5 py-2.5 flex items-center gap-2.5 focus-within:border-gold transition-colors"
    >
      <svg viewBox="0 0 24 24" class="w-4 h-4 stroke-ink-3 fill-none" stroke-width="2">
        <circle cx="11" cy="11" r="8" />
        <line x1="21" y1="21" x2="16.65" y2="16.65" />
      </svg>
      <input
        v-model="query"
        type="search"
        placeholder="Search or paste a Fashion ID…"
        class="flex-1 bg-transparent text-sm text-ink-1 placeholder:text-ink-3 focus:outline-none"
        autofocus
      />
      <span
        v-if="isFashionId(query)"
        class="text-[9px] font-extrabold text-gold bg-gold/15 px-2 py-0.5 rounded-md tracking-wider"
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

  <div v-if="!query.trim()" class="text-center text-ink-3 text-sm py-16 px-6">
    Start typing to search across creators, designs, fabrics, and sew posts.
  </div>

  <div v-else-if="loading" class="text-center text-ink-3 text-sm py-12">Searching…</div>

  <template v-else>
    <!-- Creators -->
    <section v-if="tab === 'creators'" class="px-5 py-4 bg-white">
      <div v-if="!creators.length" class="text-center text-ink-3 text-sm py-8">
        No creators match.
      </div>
      <div v-else class="grid grid-cols-2 gap-3 stagger">
        <CreatorCard
          v-for="f in creators"
          :key="f.id"
          :creator="f"
          class="!w-full"
          @click="goToCreator(f.id)"
        />
      </div>
    </section>

    <!-- Designs -->
    <section v-if="tab === 'designs'" class="px-5 py-4 bg-white">
      <div v-if="!designs.length" class="text-center text-ink-3 text-sm py-8">
        No designs match.
      </div>
      <div v-else class="grid grid-cols-2 gap-3 stagger">
        <div v-for="d in designs" :key="d.id" class="cursor-pointer" @click="goToDesign(d.id)">
          <DesignCard :design="d" class="!w-full !h-[260px]" />
        </div>
      </div>
    </section>

    <!-- Fabrics -->
    <section v-if="tab === 'fabrics'" class="px-5 py-4 bg-white">
      <div v-if="!fabrics.length" class="text-center text-ink-3 text-sm py-8">
        No fabrics match.
      </div>
      <div v-else class="grid grid-cols-2 gap-2.5 stagger">
        <article
          v-for="f in fabrics"
          :key="f.id"
          class="bg-white border border-line rounded-[18px] overflow-hidden cursor-pointer hover:border-gold transition-colors"
          @click="goToFabric(f.listingId)"
        >
          <div class="h-[100px]" :style="{ background: f.swatch }" />
          <div class="px-3 py-2">
            <div class="text-xs font-bold text-ink-1 truncate">{{ f.name }}</div>
            <div class="text-[11px] font-extrabold text-navy-1 mt-0.5">
              {{ formatNaira(f.pricePerUnit) }}
            </div>
          </div>
        </article>
      </div>
    </section>

    <!-- Posts -->
    <section v-if="tab === 'posts'" class="px-5 py-4 grid gap-2.5 bg-white">
      <div v-if="!posts.length" class="text-center text-ink-3 text-sm py-8">No posts match.</div>
      <article
        v-for="p in posts"
        :key="p.id"
        class="bg-white border border-line rounded-card p-3.5 cursor-pointer hover:border-gold transition-colors"
        @click="goToPost(p.id)"
      >
        <div class="text-sm font-bold text-ink-1 truncate">{{ p.clientName }}</div>
        <p class="text-[12px] text-ink-2 leading-relaxed mt-1 line-clamp-2">{{ p.body }}</p>
      </article>
    </section>
  </template>
</template>
