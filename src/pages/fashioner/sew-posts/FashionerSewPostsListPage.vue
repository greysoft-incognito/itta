<script setup lang="ts">
import { onMounted, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import BackButton from '@/components/layout/BackButton.vue';
import { sewPostsApi, type SewPostFilters } from '@/services/api/sew-posts';
import AppEmptyState from '@/components/ui/AppEmptyState.vue';
import SewPostCardSkeleton from '@/components/skeletons/SewPostCardSkeleton.vue';
import { formatBudgetRange, formatNaira, formatTimeAgo } from '@/utils/format';
import type { SewPost } from '@/types/domain';

const router = useRouter();

const posts = ref<SewPost[]>([]);
const loading = ref(true);
const tab = ref<NonNullable<SewPostFilters['budgetKind']>>('all');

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
  void router.push(`/fashioner/sew-posts/${id}`);
}

const filters: { key: NonNullable<SewPostFilters['budgetKind']>; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'fixed', label: 'Budget set' },
  { key: 'open', label: 'Open bid' },
];
</script>

<template>
  <section class="relative px-5 pt-12 pb-5 overflow-hidden text-white" style="background: linear-gradient(155deg,#0D1B2A,#1B2D45)">
    <div class="absolute -top-12 -right-10 w-44 h-44 rounded-full" style="background:rgba(201,168,76,0.12)" />
    <div class="relative z-10 flex items-center justify-between mb-3.5">
      <BackButton fallback="/fashioner" tone="dark" />
      <h1 class="text-base font-bold">Public sew posts</h1>
      <span class="w-9 h-9" />
    </div>
    <div class="relative z-10">
      <div class="font-display text-2xl mb-1">Find work, place bids</div>
      <div class="text-xs text-white/50">Sewees post requests. You bid your price and timeline.</div>
    </div>
  </section>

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

  <section class="px-5 pb-8 grid gap-2.5 stagger">
    <template v-if="loading">
      <SewPostCardSkeleton v-for="i in 3" :key="i" />
    </template>
    <AppEmptyState
      v-else-if="!posts.length"
      icon="posts"
      title="No posts to bid on"
      body="Try a different filter — new posts arrive throughout the day."
    />
    <article
      v-for="p in posts"
      :key="p.id"
      class="bg-white border border-line rounded-card p-4 shadow-card cursor-pointer hover:border-gold transition-colors"
      @click="open(p.id)"
    >
      <header class="flex items-center justify-between mb-2">
        <div>
          <div class="text-sm font-bold text-ink-1">{{ p.seweeName }}</div>
          <div class="text-[11px] text-ink-3 mt-0.5">{{ formatTimeAgo(p.createdAt) }} · {{ p.fashionId }}</div>
        </div>
        <span
          :class="[
            'text-[8.5px] font-extrabold px-2.5 py-1 rounded-lg tracking-wider',
            p.budget.kind === 'open' ? 'bg-teal-light text-teal' : 'bg-gold-light text-gold-dark',
          ]"
        >
          {{ p.budget.kind === 'open' ? 'OPEN' : formatNaira(p.budget.amount ?? 0, { compact: true }) }}
        </span>
      </header>
      <p class="text-[13px] text-ink-2 leading-relaxed line-clamp-2 mb-2.5">{{ p.body }}</p>
      <div class="flex flex-wrap gap-1.5 mb-2">
        <span
          v-for="t in p.tags.slice(0, 3)"
          :key="t"
          class="text-[10px] font-semibold bg-warm text-ink-2 px-2 py-1 rounded-md"
        >
          {{ t }}
        </span>
      </div>
      <div class="flex items-center justify-between pt-2 border-t border-line">
        <div class="text-[11px] text-ink-3">
          {{ p.bidCount }} bids · {{ formatBudgetRange(p.budget.amount, undefined) }}
          <span v-if="p.desiredDeliveryDays"> · {{ p.desiredDeliveryDays }} days</span>
        </div>
        <span class="text-[11px] font-bold text-navy-1">Place bid ›</span>
      </div>
    </article>
  </section>
</template>
