<script setup lang="ts">
import { onMounted, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import HeroShell from '@/components/layout/HeroShell.vue';
import SewPostCard from '@/components/domain/SewPostCard.vue';
import AppEmptyState from '@/components/ui/AppEmptyState.vue';
import SewPostCardSkeleton from '@/components/skeletons/SewPostCardSkeleton.vue';
import { sewPostsApi, type SewPostFilters } from '@/services/api/sew-posts';
import type { SewPost } from '@/types/domain';

const router = useRouter();

const posts = ref<SewPost[]>([]);
const loading = ref(true);
const tab = ref<NonNullable<SewPostFilters['budgetKind']>>('all');

const filters: { key: NonNullable<SewPostFilters['budgetKind']>; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'fixed', label: 'Budget set' },
  { key: 'open', label: 'Open bid' },
];

async function reload() {
  loading.value = true;
  posts.value = await sewPostsApi.list({ budgetKind: tab.value });
  loading.value = false;
}

onMounted(reload);
watch(tab, () => {
  void reload();
});

function open(id: string) {
  void router.push(`/sewee/posts/${id}`);
}
function createNew() {
  void router.push('/sewee/posts/new');
}
</script>

<template>
  <HeroShell
    title="Sew posts"
    back-fallback="/sewee"
    gradient="linear-gradient(155deg, #0D1B2A, #1A2840)"
  >
    <template #action>
      <button
        class="w-9 h-9 rounded-full bg-gold grid place-items-center"
        aria-label="New post"
        @click="createNew"
      >
        <svg viewBox="0 0 24 24" class="w-4 h-4 stroke-navy-1 fill-none" stroke-width="2.5" stroke-linecap="round">
          <line x1="12" y1="5" x2="12" y2="19" />
          <line x1="5" y1="12" x2="19" y2="12" />
        </svg>
      </button>
    </template>

    <div class="font-display text-2xl mb-1">Trending styles</div>
    <div class="text-xs text-white/45">
      What Sewees are commissioning. Tap to view — or post your own.
    </div>
  </HeroShell>

  <!-- Filter chips -->
  <div class="flex gap-2 px-5 py-3 overflow-x-auto no-scrollbar">
    <button
      v-for="f in filters"
      :key="f.key"
      :class="[
        'px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap border-[1.5px] transition-colors',
        tab === f.key
          ? 'bg-navy-1 text-white border-navy-1'
          : 'bg-white text-ink-2 border-line hover:border-gold',
      ]"
      @click="tab = f.key"
    >
      {{ f.label }}
    </button>
  </div>

  <!-- List — twitter-style feed: full-bleed, hairline separators, no gap. -->
  <section class="pb-8">
    <template v-if="loading">
      <div class="px-5 grid gap-2.5">
        <SewPostCardSkeleton v-for="i in 3" :key="i" />
      </div>
    </template>
    <AppEmptyState
      v-else-if="!posts.length"
      icon="posts"
      title="No posts match"
      body="Try a different filter, or be the first to post — fashioners are watching this feed."
    >
      <button class="text-sm font-bold text-navy-1" @click="createNew">Create a post →</button>
    </AppEmptyState>
    <div v-else class="stagger border-t border-line">
      <SewPostCard
        v-for="p in posts"
        :key="p.id"
        :post="p"
        variant="flat"
        @click="open(p.id)"
      />
    </div>
  </section>
</template>
