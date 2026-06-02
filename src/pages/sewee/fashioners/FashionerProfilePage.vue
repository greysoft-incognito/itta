<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import HeroShell from '@/components/layout/HeroShell.vue';
import AppAvatar from '@/components/ui/AppAvatar.vue';
import CatalogCard from '@/components/domain/CatalogCard.vue';
import AppTabs from '@/components/ui/AppTabs.vue';
import { fashionersApi } from '@/services/api/fashioners';
import { formatTimeAgo } from '@/utils/format';
import { squareImage } from '@/utils/images';
import { reliabilityLabel, effectiveRating } from '@/utils/deadline';
import { useAuthStore } from '@/stores/auth';
import { useUiStore } from '@/stores/ui';
import { useWishlistStore } from '@/stores/wishlist';
import { useGamificationTracker } from '@/composables/useGamificationTracker';
import { dayKey } from '@/utils/gamification';
import type { Fashioner, PortfolioItem, Review } from '@/types/domain';

const auth = useAuthStore();
const { track } = useGamificationTracker();
const ui = useUiStore();
const wishlist = useWishlistStore();

const route = useRoute();
const router = useRouter();

const fashioner = ref<Fashioner | null>(null);
const loading = ref(true);
const tab = ref<'portfolio' | 'catalogs' | 'reviews'>('portfolio');
const portfolio = ref<PortfolioItem[]>([]);
const reviews = ref<Review[]>([]);

onMounted(async () => {
  loading.value = true;
  const id = route.params.id as string;
  fashioner.value = await fashionersApi.detail(id);
  if (fashioner.value) {
    if (fashioner.value.id !== auth.user?.id) {
      track('fashioner-viewed', {
        forRole: 'sewee',
        key: `viewed-${id}-${dayKey(Date.now())}`,
      });
    }
    const [p, r] = await Promise.all([
      fashionersApi.portfolio(fashioner.value.id),
      fashionersApi.reviews(fashioner.value.id),
    ]);
    portfolio.value = p;
    reviews.value = r;
  }
  loading.value = false;
});

const specStr = computed(() => (fashioner.value?.specialisms ?? []).join(' · '));
const reliability = computed(() => {
  const score = fashioner.value?.reliabilityScore;
  if (score == null) return null;
  return { score, ...reliabilityLabel(score) };
});
const effRating = computed(() => {
  if (!fashioner.value) return 0;
  const score = fashioner.value.reliabilityScore;
  return score == null ? fashioner.value.rating : effectiveRating(fashioner.value.rating, score);
});

const isSelf = computed(() => fashioner.value?.id === auth.user?.id);
const isFollowing = computed(() =>
  fashioner.value ? wishlist.hasFashioner(fashioner.value.id) : false,
);
function toggleFollow() {
  if (!fashioner.value) return;
  const was = isFollowing.value;
  wishlist.toggleFashioner(fashioner.value.id);
  ui.toast(
    was ? `Unfollowed ${fashioner.value.name}` : `Following ${fashioner.value.name}`,
    'success',
  );
}

function sendRequest() {
  if (!fashioner.value) return;
  void router.push({
    path: '/sewee/sew-request',
    query: { fashioner: fashioner.value.id },
  });
}

function openCatalog(id: string) {
  void router.push(`/catalogs/${id}`);
}

// Star pip count helper
function stars(n: number) {
  return Array.from({ length: 5 }, (_, i) => i < Math.round(n));
}
</script>

<template>
  <main v-if="loading" class="min-h-[60vh] grid place-items-center text-ink-3">Loading…</main>

  <template v-else-if="fashioner">
    <HeroShell
      title="Fashioner"
      back-fallback="/sewee"
      gradient="linear-gradient(160deg, #0d1b2a, #1b2d45)"
    >
      <template #action>
        <button class="w-9 h-9 rounded-full bg-white/10 grid place-items-center" aria-label="Share">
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
          :name="fashioner.name"
          size="xl"
          tone="gold"
          shape="square"
          :online="fashioner.online"
        />
      </div>
      <h1 class="relative z-10 font-display text-2xl text-white">{{ fashioner.name }}</h1>
      <div class="relative z-10 text-xs text-white/50 mt-1 flex items-center gap-1.5">
        <svg viewBox="0 0 24 24" class="w-3 h-3 stroke-gold fill-none" stroke-width="2">
          <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z" />
          <circle cx="12" cy="10" r="3" />
        </svg>
        {{ fashioner.location }}
      </div>
      <div class="relative z-10 text-[11px] text-gold font-semibold mt-1.5">
        {{ specStr }}<span v-if="fashioner.proSubscriber"> · PRO</span>
      </div>
      <div v-if="reliability" class="relative z-10 mt-2">
        <span
          :class="[
            'inline-flex items-center gap-1 text-[10px] font-extrabold px-2 py-1 rounded-md tracking-wide',
            reliability.tone === 'teal' && 'bg-teal text-white',
            reliability.tone === 'gold' && 'bg-gold text-navy-1',
            reliability.tone === 'coral' && 'bg-coral text-white',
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
          <div class="text-base font-extrabold font-display">{{ fashioner.followerCount ?? 0 }}</div>
          <div class="text-[8.5px] text-white/45 font-semibold tracking-wider">FOLLOWERS</div>
        </div>
        <div class="text-center border-l border-white/10">
          <div class="text-base font-extrabold font-display">{{ fashioner.reviewCount }}</div>
          <div class="text-[8.5px] text-white/45 font-semibold tracking-wider">REVIEWS</div>
        </div>
        <div class="text-center border-l border-white/10">
          <div class="text-base font-extrabold font-display">{{ effRating.toFixed(1) }}</div>
          <div class="text-[8.5px] text-white/45 font-semibold tracking-wider">RATING</div>
        </div>
        <div class="text-center border-l border-white/10">
          <div class="text-base font-extrabold font-display">{{ fashioner.completedJobs }}</div>
          <div class="text-[8.5px] text-white/45 font-semibold tracking-wider">COMPLETED</div>
        </div>
        <div class="text-center border-l border-white/10">
          <div class="text-base font-extrabold font-display">{{ fashioner.avgTurnaroundDays }}d</div>
          <div class="text-[8.5px] text-white/45 font-semibold tracking-wider">AVG TIME</div>
        </div>
      </div>

      <div v-if="!isSelf" class="mt-3">
        <button
          type="button"
          :class="[
            'w-full py-2.5 rounded-btn text-sm font-extrabold transition-colors tap-press',
            isFollowing
              ? 'bg-white text-navy-1 border-[1.5px] border-white'
              : 'bg-gold text-navy-1 hover:brightness-105',
          ]"
          @click="toggleFollow"
        >
          {{ isFollowing ? 'Following ✓' : 'Follow' }}
        </button>
      </div>
    </HeroShell>

    <!-- Tabs -->
    <AppTabs
      v-model="tab"
      :tabs="[
        { key: 'portfolio', label: 'Portfolio', badge: portfolio.length || null },
        { key: 'catalogs', label: 'Catalogs', badge: (fashioner.catalogs ?? []).length || null },
        { key: 'reviews', label: 'Reviews', badge: reviews.length || null },
      ]"
    />

    <!-- Tab content: Portfolio -->
    <section v-if="tab === 'portfolio'" class="pb-32">
      <div class="itta-section">
        <h2 class="itta-section-title">Recent work</h2>
        <span class="itta-section-link">{{ portfolio.length }} pieces</span>
      </div>
      <div v-if="!portfolio.length" class="text-center text-ink-3 text-sm py-10">
        No portfolio yet.
      </div>
      <div v-else class="grid grid-cols-2 gap-2.5 px-5 stagger">
        <article
          v-for="p in portfolio"
          :key="p.id"
          class="aspect-square rounded-[14px] relative overflow-hidden cursor-pointer hover:scale-[1.02] transition-transform bg-warm"
        >
          <img
            :src="squareImage(`portfolio-${p.id}`)"
            :alt="p.garmentTag ?? ''"
            loading="lazy"
            class="absolute inset-0 w-full h-full object-cover"
          />
          <div class="absolute inset-0 mix-blend-multiply opacity-30" :style="{ background: p.swatch }" />
          <div
            v-if="p.garmentTag"
            class="absolute bottom-2 left-2 text-[9px] font-bold text-white bg-navy-1/60 backdrop-blur px-2 py-0.5 rounded-md uppercase tracking-wider z-10"
          >
            {{ p.garmentTag }}
          </div>
        </article>
      </div>
    </section>

    <!-- Tab content: Catalogs -->
    <section v-if="tab === 'catalogs'" class="pb-32">
      <div class="itta-section">
        <h2 class="itta-section-title">Design catalogs</h2>
        <span class="itta-section-link">{{ (fashioner.catalogs ?? []).length }} collections</span>
      </div>
      <div
        v-if="(fashioner.catalogs ?? []).length === 0"
        class="text-center text-ink-3 text-sm py-10"
      >
        No catalogs yet.
      </div>
      <div class="grid gap-2.5 px-5 stagger">
        <CatalogCard
          v-for="c in fashioner.catalogs ?? []"
          :key="c.id"
          :catalog="c"
          @click="openCatalog(c.id)"
        />
      </div>
    </section>

    <!-- Tab content: Reviews -->
    <section v-if="tab === 'reviews'" class="pb-32 px-5">
      <div class="flex items-center gap-4 py-5 border-b border-line mb-3">
        <div class="font-display text-5xl font-extrabold text-navy-1">{{ fashioner.rating.toFixed(1) }}</div>
        <div>
          <div class="flex gap-0.5 text-gold mb-1">
            <svg
              v-for="(filled, i) in stars(fashioner.rating)"
              :key="i"
              viewBox="0 0 24 24"
              class="w-4 h-4 stroke-gold"
              :class="filled ? 'fill-gold' : 'fill-none'"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
            </svg>
          </div>
          <div class="text-xs text-ink-3 font-semibold">
            {{ fashioner.reviewCount }} reviews from real Sewees
          </div>
        </div>
      </div>

      <div v-if="!reviews.length" class="text-center text-ink-3 text-sm py-10">
        No reviews yet.
      </div>
      <ul v-else class="grid gap-3">
        <li v-for="r in reviews" :key="r.id" class="bg-white border border-line rounded-card p-4">
          <header class="flex items-center gap-2.5 mb-2">
            <div class="w-9 h-9 rounded-full bg-warm grid place-items-center text-xs font-extrabold text-navy-3">
              {{ r.seweeInitials }}
            </div>
            <div class="min-w-0 flex-1">
              <div class="text-sm font-bold text-ink-1 truncate">{{ r.seweeName }}</div>
              <div class="flex items-center gap-1 mt-0.5">
                <svg
                  v-for="(filled, i) in stars(r.rating)"
                  :key="i"
                  viewBox="0 0 24 24"
                  class="w-3 h-3 stroke-gold"
                  :class="filled ? 'fill-gold' : 'fill-none'"
                  stroke-width="2"
                >
                  <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                </svg>
                <span class="text-[10px] text-ink-3 ml-1">{{ formatTimeAgo(r.createdAt) }}</span>
              </div>
            </div>
            <span
              v-if="r.garmentTag"
              class="text-[10px] font-semibold bg-warm text-ink-2 px-2 py-0.5 rounded-md"
            >
              {{ r.garmentTag }}
            </span>
          </header>
          <p class="text-[13px] text-ink-2 leading-relaxed">{{ r.body }}</p>
          <div v-if="r.fashionerReply" class="mt-2.5 pl-3 border-l-2 border-gold">
            <div class="text-[10px] font-bold text-gold-dark tracking-wider mb-0.5">FASHIONER REPLIED</div>
            <p class="text-[12px] text-ink-2 leading-relaxed">{{ r.fashionerReply }}</p>
          </div>
        </li>
      </ul>
    </section>

    <!-- Sticky CTA -->
    <div
      class="fixed left-0 right-0 bottom-[88px] z-40 px-5 pt-4 pb-3 bg-gradient-to-t from-cream via-cream/95 to-transparent"
    >
      <button class="itta-btn itta-btn-primary" @click="sendRequest">
        <svg
          viewBox="0 0 24 24"
          class="w-5 h-5 stroke-white fill-none"
          stroke-width="2.5"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
          <path d="M14 2v6h6" />
        </svg>
        Send sew request
      </button>
    </div>
  </template>

  <main v-else class="min-h-[60vh] grid place-items-center text-ink-3">Fashioner not found.</main>
</template>
