<script setup lang="ts">
// Diaspora market (`/diaspora`): a separate shop window for clients living
// abroad. Same designs, tailors and direct sew-request flow as the rest of the
// app, but only the designs a tailor or curator tagged as available to the
// diaspora, split into Winter and Summer sections so someone in Manchester in
// January is not scrolling through linen kaftans.
//
// Reached from the home page banner. Tapping a design opens the normal design
// page; "Request this design" there carries the diaspora flag into the sew
// request so the client picks a delivery country and the tailor quotes
// shipping. Prices are in NGN throughout.
//
// Data: GET /designs?diaspora=true&season=… (itta-api diaspora support, live since 2026-11-17). Until that
// ships the server ignores both params, so `onlyDiaspora` filters the response
// here and the page shows its "coming soon" empty state instead of the whole
// home-market catalogue.
defineOptions({ name: 'DiasporaMarketPage' });
import { computed, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import BackButton from '@/components/layout/BackButton.vue';
import IconSearch from '@/components/icons/IconSearch.vue';
import AppEmptyState from '@/components/ui/AppEmptyState.vue';
import { designsApi } from '@/services/api/designs';
import { useAuthStore } from '@/stores/auth';
import { useUiStore } from '@/stores/ui';
import { formatNaira } from '@/utils/format';
import { designImageFor } from '@/utils/images';
import { splitByParity } from '@/utils/feed-layout';
import { filterByContentPref } from '@/utils/content-pref';
import { onlyDiaspora, seasonLabel, type SeasonFilter } from '@/utils/diaspora';
import type { Client, Design } from '@/types/domain';
import allHero from '@/assets/diaspora/all-hero.jpeg';
import winterHero from '@/assets/diaspora/winter-hero.jpeg';
import summerHero from '@/assets/diaspora/summer-hero.jpeg';

const route = useRoute();
const router = useRouter();
const auth = useAuthStore();
const ui = useUiStore();

const PER_PAGE = 24;

const TABS: { key: SeasonFilter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'winter', label: 'Winter' },
  { key: 'summer', label: 'Summer' },
];

// Hero copy + photo per tab. `position` keeps the subject in frame when the
// portrait photo is cropped to the wide hero.
const SEASON_COPY: Record<
  SeasonFilter,
  { title: string; body: string; image: string; position: string }
> = {
  all: {
    title: 'Made in Nigeria, worn anywhere',
    body: 'Designs our tailors will sew to your measurements and ship abroad.',
    image: allHero,
    position: '50% 46%',
  },
  winter: {
    title: 'Winter designs',
    body: 'Lined, layered and heavier fabrics for cold weather.',
    image: winterHero,
    position: '50% 55%',
  },
  summer: {
    title: 'Summer designs',
    body: 'Light, breathable pieces for warm weather.',
    image: summerHero,
    position: '50% 12%',
  },
};

// `?season=winter|summer` deep-links a tab (the home banner uses it).
function seasonFromQuery(): SeasonFilter {
  const q = route.query.season;
  return q === 'winter' || q === 'summer' ? q : 'all';
}

const season = ref<SeasonFilter>(seasonFromQuery());
const search = ref('');

const designs = ref<Design[]>([]);
const page = ref(1);
const lastPage = ref(1);
const loading = ref(false);
const loadingMore = ref(false);
const failed = ref(false);

// Guards against a slow response for a tab/search the user has already left.
let requestSeq = 0;

async function load(reset: boolean) {
  const seq = ++requestSeq;
  if (reset) {
    page.value = 1;
    loading.value = true;
  } else {
    loadingMore.value = true;
  }
  failed.value = false;
  try {
    const res = await designsApi.list({
      diaspora: true,
      season: season.value === 'all' ? undefined : season.value,
      search: search.value.trim() || undefined,
      page: page.value,
      perPage: PER_PAGE,
    });
    if (seq !== requestSeq) return;
    const fresh = onlyDiaspora(res.data ?? [], season.value);
    designs.value = reset ? fresh : [...designs.value, ...fresh];
    lastPage.value = res.meta?.lastPage ?? 1;
  } catch {
    if (seq !== requestSeq) return;
    failed.value = true;
    if (reset) designs.value = [];
  } finally {
    if (seq === requestSeq) {
      loading.value = false;
      loadingMore.value = false;
    }
  }
}

function loadMore() {
  if (loadingMore.value || page.value >= lastPage.value) return;
  page.value += 1;
  void load(false);
}

function pickSeason(key: SeasonFilter) {
  if (key === season.value) return;
  season.value = key;
  void router.replace({ query: key === 'all' ? {} : { season: key } });
  void load(true);
}

let searchTimer: ReturnType<typeof setTimeout> | null = null;
watch(search, () => {
  if (searchTimer) clearTimeout(searchTimer);
  searchTimer = setTimeout(() => void load(true), 300);
});

onMounted(() => void load(true));

const contentPref = computed(() => (auth.user as Client | null)?.contentGender ?? 'all');
const visible = computed(() => filterByContentPref(designs.value, contentPref.value));
const columns = computed(() => splitByParity(visible.value));
const hasMore = computed(() => page.value < lastPage.value);
const copy = computed(() => SEASON_COPY[season.value]);

function openDesign(d: Design) {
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
  <header class="sticky top-0 z-40 bg-white px-5 py-3 flex items-center gap-2">
    <BackButton fallback="/client" />
    <div
      class="flex-1 border border-cui-line rounded-[14px] pl-3.5 pr-0.5 py-0.5 flex items-center gap-1.5 focus-within:border-cui-accent transition-colors"
    >
      <input
        v-model="search"
        type="search"
        placeholder="Search coats, kaftans, gowns…"
        aria-label="Search diaspora designs"
        class="flex-1 min-w-0 bg-transparent text-xs text-cui-ink placeholder:text-cui-mute focus:outline-none"
      />
      <span
        class="w-8 h-8 rounded-[10px] bg-cui-accent text-white grid place-items-center shrink-0"
      >
        <IconSearch :size="14" />
      </span>
    </div>
  </header>

  <!-- Photo hero in the CategoryHero idiom (full-bleed photo, display
       headline) with an ink fade at the foot so the photo stays clear. The photo swaps with the season tab. -->
  <section class="relative h-[230px] overflow-hidden bg-cui-ink">
    <Transition name="hero-fade">
      <img
        :key="season"
        :src="copy.image"
        alt=""
        class="absolute inset-0 w-full h-full object-cover"
        :style="{ objectPosition: copy.position }"
      />
    </Transition>
    <div
      class="absolute inset-0"
      style="
        background: linear-gradient(
          180deg,
          rgba(15, 23, 42, 0.1) 0%,
          rgba(15, 23, 42, 0.3) 42%,
          rgba(30, 27, 75, 0.92) 100%
        );
      "
    />
    <div class="absolute inset-0 p-5 flex flex-col justify-end text-white">
      <span class="text-xs font-medium tracking-[0.22em] uppercase text-white/80 mb-1">
        Diaspora market
      </span>
      <h1 class="font-display text-2xl font-bold leading-[1.05] drop-shadow-sm">
        {{ copy.title }}
      </h1>
      <p class="text-xs text-white/85 mt-1.5 leading-snug max-w-[300px]">{{ copy.body }}</p>
    </div>
  </section>

  <p class="bg-white px-5 pt-3 pb-3 text-xs text-cui-mute leading-snug">
    Prices are in naira. Your tailor adds shipping to your country when they quote.
  </p>

  <!-- Season tabs. Same filter-chip pattern as Rentals: panel fill when
       idle, ink when selected. -->
  <div class="bg-white px-5 pb-3 flex gap-2" role="tablist" aria-label="Season">
    <button
      v-for="t in TABS"
      :key="t.key"
      type="button"
      role="tab"
      :aria-selected="season === t.key"
      :class="[
        'px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors inline-flex items-center gap-1.5',
        season === t.key
          ? 'bg-cui-ink text-white'
          : 'bg-cui-panel text-cui-body hover:bg-cui-line/60',
      ]"
      @click="pickSeason(t.key)"
    >
      <svg
        v-if="t.key === 'winter'"
        viewBox="0 0 24 24"
        class="w-3.5 h-3.5 stroke-current fill-none"
        stroke-width="2"
        stroke-linecap="round"
        aria-hidden="true"
      >
        <line x1="12" y1="2" x2="12" y2="22" />
        <line x1="3.3" y1="7" x2="20.7" y2="17" />
        <line x1="3.3" y1="17" x2="20.7" y2="7" />
      </svg>
      <svg
        v-else-if="t.key === 'summer'"
        viewBox="0 0 24 24"
        class="w-3.5 h-3.5 stroke-current fill-none"
        stroke-width="2"
        stroke-linecap="round"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="4" />
        <path
          d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"
        />
      </svg>
      {{ t.label }}
    </button>
  </div>

  <section class="bg-white pb-8">
    <div v-if="loading" class="px-3 pt-3 flex items-start gap-2">
      <div v-for="col in 2" :key="`sk-col-${col}`" class="flex-1 min-w-0">
        <div v-for="i in 3" :key="`sk-${col}-${i}`" class="mb-3">
          <div class="aspect-[4/5] rounded-[8px] bg-cui-panel animate-pulse" />
          <div class="h-3 w-3/4 rounded bg-cui-panel animate-pulse mt-2" />
          <div class="h-3 w-1/3 rounded bg-cui-panel animate-pulse mt-1.5" />
        </div>
      </div>
    </div>

    <div v-else-if="failed && !visible.length" class="text-center">
      <AppEmptyState
        icon="generic"
        title="Could not load the diaspora market"
        body="Check your connection and try again."
      />
      <button
        type="button"
        class="text-sm font-bold text-cui-accent -mt-6 py-2 px-4"
        @click="load(true)"
      >
        Try again
      </button>
    </div>

    <AppEmptyState
      v-else-if="!visible.length && search.trim()"
      icon="search"
      title="Nothing matches that search"
      body="Try a different word, or switch season."
    />

    <AppEmptyState
      v-else-if="!visible.length"
      icon="fabric"
      :title="
        season === 'all'
          ? 'Diaspora designs are on the way'
          : `No ${seasonLabel(season).toLowerCase()} designs yet`
      "
      body="Tailors are adding the pieces they can sew and ship abroad. Check back soon."
    />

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
            class="feed-item cursor-pointer"
            @click="openDesign(d)"
          >
            <div class="aspect-[4/5] rounded-[8px] overflow-hidden bg-cui-panel relative">
              <img
                :src="designImageFor(d)"
                :alt="d.title"
                loading="lazy"
                class="absolute inset-0 w-full h-full object-cover"
              />
              <span
                class="absolute top-2 left-2 bg-white/90 text-cui-ink text-[10px] leading-4 font-semibold px-2 py-0.5 rounded-md"
              >
                {{ seasonLabel(d.season) }}
              </span>
            </div>
            <div class="px-0.5 pt-1">
              <div class="text-sm text-cui-ink leading-snug truncate" :title="d.title">
                {{ d.title }}
              </div>
              <div class="text-xs text-cui-mute truncate mt-px">by {{ d.providerName }}</div>
              <div class="flex items-baseline gap-1 mt-1">
                <span class="text-[15px] font-bold text-cui-ink tabular-nums">
                  {{ d.isPremium ? 'Premium' : formatNaira(d.price) }}
                </span>
                <span v-if="!d.isPremium" class="text-xs text-cui-mute">+ shipping</span>
              </div>
            </div>
          </article>
        </div>
      </div>

      <div v-if="hasMore" class="px-5 pt-2 text-center">
        <button
          type="button"
          class="text-sm font-bold text-cui-accent py-2.5 px-5 rounded-btn bg-cui-accent/10 disabled:opacity-60"
          :disabled="loadingMore"
          @click="loadMore"
        >
          {{ loadingMore ? 'Loading…' : 'Show more' }}
        </button>
      </div>
    </template>
  </section>

  <!-- How it works. Always shown so an empty market still explains itself. -->
  <section class="section-gap bg-white px-5 py-5">
    <h2 class="text-xs font-medium text-cui-mute tracking-wide mb-3">HOW IT WORKS</h2>
    <ol class="grid gap-3">
      <li
        v-for="(s, i) in [
          {
            title: 'Pick a design',
            body: 'Browse by season and open the one you like.',
          },
          {
            title: 'Send a sew request',
            body: 'Your saved measurements go with it, plus the country to deliver to.',
          },
          {
            title: 'Agree the quote',
            body: 'The tailor replies with a price in naira that includes shipping to you.',
          },
        ]"
        :key="s.title"
        class="flex gap-3"
      >
        <span
          class="w-6 h-6 rounded-full bg-cui-accent/10 text-cui-accent-deep text-xs font-bold grid place-items-center shrink-0"
        >
          {{ i + 1 }}
        </span>
        <div class="min-w-0">
          <div class="text-sm font-semibold text-cui-ink">{{ s.title }}</div>
          <div class="text-xs text-cui-mute mt-0.5 leading-snug">{{ s.body }}</div>
        </div>
      </li>
    </ol>
  </section>
</template>

<style scoped>
.hero-fade-enter-active,
.hero-fade-leave-active {
  transition: opacity 350ms ease;
}
.hero-fade-enter-from,
.hero-fade-leave-to {
  opacity: 0;
}
</style>
