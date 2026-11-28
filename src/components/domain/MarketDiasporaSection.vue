<script setup lang="ts">
// The Diaspora section of the marketplace: what the right-hand pane shows
// when "Diaspora" is picked in the category sidebar. A compact version of the
// full Diaspora market page (`/diaspora`): photo header, season chips and a
// two-column grid of the designs tailors will sew and ship abroad, with a
// link through to the full page for search and the rest of the list.
//
// Data: GET /designs?diaspora=true&season=… . `onlyDiaspora` also filters the
// response, so a server that ignores the params can never fill this section
// with home-market designs.
import { computed, onMounted, ref } from 'vue';
import { RouterLink, useRouter } from 'vue-router';
import AppSkeleton from '@/components/ui/AppSkeleton.vue';
import { designsApi } from '@/services/api/designs';
import { useAuthStore } from '@/stores/auth';
import { useUiStore } from '@/stores/ui';
import { formatNaira } from '@/utils/format';
import { designImageFor } from '@/utils/images';
import { splitByParity } from '@/utils/feed-layout';
import { onlyDiaspora, seasonLabel, type SeasonFilter } from '@/utils/diaspora';
import type { Client, Design } from '@/types/domain';
import allHero from '@/assets/diaspora/all-hero.jpeg';
import winterHero from '@/assets/diaspora/winter-hero.jpeg';
import summerHero from '@/assets/diaspora/summer-hero.jpeg';

const PER_PAGE = 20;

const router = useRouter();
const auth = useAuthStore();
const ui = useUiStore();

const TABS: { key: SeasonFilter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'winter', label: 'Winter' },
  { key: 'summer', label: 'Summer' },
];
const HERO: Record<SeasonFilter, { image: string; position: string; title: string }> = {
  all: { image: allHero, position: '50% 40%', title: 'Sewn here, shipped abroad' },
  winter: { image: winterHero, position: '50% 50%', title: 'Winter designs' },
  summer: { image: summerHero, position: '50% 12%', title: 'Summer designs' },
};

const season = ref<SeasonFilter>('all');
const designs = ref<Design[]>([]);
const loading = ref(true);
const hasMore = ref(false);
let seq = 0;

async function load() {
  const mine = ++seq;
  loading.value = true;
  try {
    const res = await designsApi.list({
      diaspora: true,
      season: season.value === 'all' ? undefined : season.value,
      perPage: PER_PAGE,
    });
    if (mine !== seq) return;
    designs.value = onlyDiaspora(res.data ?? [], season.value);
    hasMore.value = (res.meta?.lastPage ?? 1) > 1;
  } catch {
    if (mine === seq) designs.value = [];
  } finally {
    if (mine === seq) loading.value = false;
  }
}
onMounted(load);

function pick(key: SeasonFilter) {
  if (key === season.value) return;
  season.value = key;
  void load();
}

const columns = computed(() => splitByParity(designs.value));
const fullMarketLink = computed(() => ({
  path: '/diaspora',
  query: season.value === 'all' ? {} : { season: season.value },
}));

function open(d: Design) {
  const client = auth.user as Client | null;
  if (d.isPremium && !client?.plusSubscriber) {
    ui.toast('This design is for Premium members', 'info');
    void router.push('/settings/subscription');
    return;
  }
  void router.push(`/designs/${d.id}`);
}
</script>

<template>
  <div>
    <!-- Photo header, same ink fade as the full Diaspora market hero. -->
    <RouterLink :to="fullMarketLink" class="relative block h-[132px] overflow-hidden bg-cui-ink">
      <img
        :key="season"
        :src="HERO[season].image"
        alt=""
        class="absolute inset-0 w-full h-full object-cover"
        :style="{ objectPosition: HERO[season].position }"
      />
      <div
        class="absolute inset-0"
        style="
          background: linear-gradient(
            180deg,
            rgba(15, 23, 42, 0.1) 0%,
            rgba(15, 23, 42, 0.35) 40%,
            rgba(30, 27, 75, 0.92) 100%
          );
        "
      />
      <div class="absolute inset-0 p-3 flex flex-col justify-end text-white">
        <span class="text-[10px] font-medium tracking-[0.2em] uppercase text-white/80">
          Diaspora market
        </span>
        <h2 class="font-display text-lg font-bold leading-tight">{{ HERO[season].title }}</h2>
      </div>
    </RouterLink>

    <p class="px-3 pt-3 text-xs text-cui-mute leading-snug">
      Made to your measurements and shipped to you abroad. Prices in naira; the tailor adds
      shipping.
    </p>

    <div class="px-3 pt-3 flex gap-1.5" role="tablist" aria-label="Season">
      <button
        v-for="t in TABS"
        :key="t.key"
        type="button"
        role="tab"
        :aria-selected="season === t.key"
        :class="[
          'px-3 py-1.5 rounded-full text-xs font-semibold transition-colors',
          season === t.key ? 'bg-cui-ink text-white' : 'bg-cui-panel text-cui-body',
        ]"
        @click="pick(t.key)"
      >
        {{ t.label }}
      </button>
    </div>

    <div v-if="loading" class="px-3 pt-3 flex items-start gap-2">
      <div v-for="col in 2" :key="`sk-${col}`" class="flex-1 min-w-0">
        <div v-for="i in 2" :key="i" class="mb-3">
          <AppSkeleton w="w-full" h="h-[150px]" rounded="md" />
          <AppSkeleton w="w-2/3" h="h-3" class="mt-1.5" />
        </div>
      </div>
    </div>

    <div v-else-if="!designs.length" class="px-4 py-10 text-center">
      <div class="text-sm font-bold text-cui-ink">
        {{
          season === 'all'
            ? 'Diaspora designs are on the way'
            : `No ${seasonLabel(season).toLowerCase()} designs yet`
        }}
      </div>
      <p class="text-xs text-cui-mute mt-1.5 leading-relaxed">
        Tailors are adding the pieces they can sew and ship abroad. Check back soon.
      </p>
    </div>

    <template v-else>
      <div class="px-3 pt-3 flex items-start gap-2">
        <div
          v-for="(col, ci) in [columns.left, columns.right]"
          :key="`col-${ci}`"
          class="flex-1 min-w-0"
        >
          <article
            v-for="d in col"
            :key="d.id"
            class="mb-3 cursor-pointer"
            data-testid="market-diaspora-card"
            @click="open(d)"
          >
            <div class="aspect-[4/5] rounded-[8px] overflow-hidden bg-cui-panel relative">
              <img
                :src="designImageFor(d)"
                :alt="d.title"
                loading="lazy"
                class="absolute inset-0 w-full h-full object-cover"
              />
              <span
                class="absolute top-1.5 left-1.5 bg-white/90 text-cui-ink text-[10px] leading-4 font-semibold px-1.5 py-px rounded-md"
              >
                {{ seasonLabel(d.season) }}
              </span>
            </div>
            <div class="text-xs text-cui-ink leading-4 truncate mt-1" :title="d.title">
              {{ d.title }}
            </div>
            <div class="text-xs font-bold text-cui-ink tabular-nums mt-px">
              {{ d.isPremium ? 'Premium' : formatNaira(d.price) }}
            </div>
          </article>
        </div>
      </div>
    </template>

    <div class="px-3 pt-2 pb-8">
      <RouterLink
        :to="fullMarketLink"
        class="block text-center text-sm font-bold text-cui-accent py-2.5 rounded-btn bg-cui-accent/10"
      >
        {{ hasMore ? 'See all diaspora designs' : 'Open the Diaspora market' }} ›
      </RouterLink>
    </div>
  </div>
</template>
