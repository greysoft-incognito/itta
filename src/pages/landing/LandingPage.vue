<script setup lang="ts">
// First-time onboarding (3 swipeable full-screen slides) → login.
// localStorage flag `itta.seenOnboarding` gates this so returning visitors
// drop straight into /auth/login. Authenticated users skip to their dashboard.

import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import HeroDecor from '@/components/layout/HeroDecor.vue';
import AppLogo from '@/components/ui/AppLogo.vue';
import { useAuthStore } from '@/stores/auth';

const router = useRouter();
const auth = useAuthStore();

const SEEN_KEY = 'itta.seenOnboarding';

type SlideTone = 'gold' | 'teal' | 'coral';
interface Slide {
  tone: SlideTone;
  eyebrow: string;
  title: string;
  body: string;
}
const slides: Slide[] = [
  {
    tone: 'gold',
    eyebrow: 'YOUR BODY, REMEMBERED',
    title: 'Measure once.\nWear forever.',
    body: 'Save your measurements once and Itta attaches them to every sew request, no more chasing tailors with tape-measure photos.',
  },
  {
    tone: 'teal',
    eyebrow: 'FROM CUT TO DELIVERY',
    title: 'See every stitch.',
    body: 'Six milestones, photo updates from your tailor at each one. You know exactly where your outfit is.',
  },
  {
    tone: 'coral',
    eyebrow: 'PICK YOUR MAKER',
    title: 'Post.\nReceive bids.\nChoose.',
    body: 'Describe what you want sewn. Real tailors with verified ratings bid, you pick the one that fits.',
  },
];

const index = ref(0);
const track = ref<HTMLElement | null>(null);

function onScroll() {
  if (!track.value) return;
  const w = track.value.clientWidth;
  if (w <= 0) return;
  index.value = Math.round(track.value.scrollLeft / w);
}

function scrollToIndex(i: number) {
  if (!track.value) return;
  track.value.scrollTo({ left: i * track.value.clientWidth, behavior: 'smooth' });
}

function next() {
  if (index.value < slides.length - 1) scrollToIndex(index.value + 1);
  else finish('/auth/role');
}
function skip() {
  finish();
}
function finish(to = '/auth/login') {
  try {
    window.localStorage.setItem(SEEN_KEY, '1');
  } catch {
    /* private mode etc., just navigate */
  }
  void router.replace(to);
}

const isLast = computed(() => index.value === slides.length - 1);
const nextLabel = computed(() => (isLast.value ? 'Get started' : 'Next'));

onMounted(() => {
  // Authenticated users never see onboarding/landing, go to their dashboard.
  if (auth.isAuthenticated) {
    void router.replace(auth.dashboardPath());
    return;
  }
  // Returning visitors who already saw onboarding go straight to login.
  try {
    if (window.localStorage.getItem(SEEN_KEY)) {
      void router.replace('/auth/login');
    }
  } catch {
    /* ignore */
  }
});
</script>

<template>
  <main class="min-h-screen bg-white flex flex-col">
    <!-- Header: logo on the left, Skip on the right (last slide hides it). -->
    <header
      class="px-5 pb-2 flex items-center justify-between bg-white"
      style="padding-top: max(0.75rem, env(safe-area-inset-top))"
    >
      <AppLogo tone="dark" :height="28" />
      <button
        v-if="!isLast"
        type="button"
        class="text-xs font-bold text-cui-mute hover:text-cui-ink transition-colors"
        @click="skip"
      >
        Skip
      </button>
      <span v-else class="w-12" />
    </header>

    <!-- Slide track, full-bleed, native scroll-snap. Each slide fills the
         remaining viewport height between header and the action footer. -->
    <div
      ref="track"
      class="flex-1 flex overflow-x-auto overflow-y-hidden snap-x snap-mandatory no-scrollbar"
      @scroll.passive="onScroll"
    >
      <section
        v-for="(s, i) in slides"
        :key="i"
        class="min-w-full snap-start flex flex-col items-center justify-start px-6 pt-4 pb-2"
      >
        <!-- Illustration: big SVG inside a tinted halo so it fills nicely. -->
        <div
          :class="[
            'relative w-full max-w-md aspect-square grid place-items-center mt-2 mb-6 rounded-[40px] overflow-hidden',
            s.tone === 'gold' && 'bg-cui-accent/10',
            s.tone === 'teal' && 'bg-cui-panel',
            s.tone === 'coral' && 'bg-cui-accent/5',
          ]"
        >
          <HeroDecor tone="mixed" class="opacity-30" />

          <!-- Slide 1, measurements -->
          <svg
            v-if="s.tone === 'gold'"
            viewBox="0 0 320 320"
            class="relative w-[88%] h-[88%]"
            aria-hidden="true"
          >
            <circle cx="160" cy="170" r="120" fill="#F5EDD4" opacity="0.6" />
            <!-- torso silhouette -->
            <path
              d="M125 70c0-10 16-18 35-18s35 8 35 18c0 6-4 11-10 14 6 6 9 13 9 22 0 12-6 22-14 28v82c0 18-9 26-20 26s-20-8-20-26v-82c-8-6-14-16-14-28 0-9 3-16 9-22-6-3-10-8-10-14Z"
              fill="#0D1B2A"
              opacity="0.9"
            />
            <!-- measurement dots -->
            <circle cx="160" cy="118" r="7" fill="#C9A84C" />
            <circle cx="160" cy="160" r="7" fill="#C9A84C" />
            <circle cx="160" cy="208" r="7" fill="#C9A84C" />
            <!-- tape arc -->
            <path
              d="M70 160c0 50 40 90 90 90s90-40 90-90"
              stroke="#8A7233"
              stroke-width="4"
              fill="none"
              stroke-linecap="round"
              stroke-dasharray="2 8"
            />
            <text x="80" y="180" font-size="12" fill="#8A7233" font-weight="700">36</text>
            <text x="225" y="180" font-size="12" fill="#8A7233" font-weight="700">38</text>
          </svg>

          <!-- Slide 2, milestones / order tracking -->
          <svg
            v-else-if="s.tone === 'teal'"
            viewBox="0 0 320 320"
            class="relative w-[88%] h-[88%]"
            aria-hidden="true"
          >
            <circle cx="160" cy="160" r="120" fill="#E1F5EE" opacity="0.6" />
            <path
              d="M70 220 L120 160 L170 200 L230 100 L260 60"
              stroke="#1D9E75"
              stroke-width="4"
              fill="none"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
            <g>
              <circle cx="70" cy="220" r="14" fill="#1D9E75" />
              <path
                d="M64 220 L68 224 L76 215"
                stroke="white"
                stroke-width="3"
                fill="none"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </g>
            <g>
              <circle cx="120" cy="160" r="14" fill="#1D9E75" />
              <path
                d="M114 160 L118 164 L126 155"
                stroke="white"
                stroke-width="3"
                fill="none"
                stroke-linecap="round"
              />
            </g>
            <g>
              <circle cx="170" cy="200" r="14" fill="#1D9E75" />
              <path
                d="M164 200 L168 204 L176 195"
                stroke="white"
                stroke-width="3"
                fill="none"
                stroke-linecap="round"
              />
            </g>
            <circle cx="230" cy="100" r="18" fill="#C9A84C" />
            <circle
              cx="230"
              cy="100"
              r="26"
              fill="none"
              stroke="#C9A84C"
              stroke-width="2"
              opacity="0.4"
            />
            <circle cx="260" cy="60" r="10" fill="white" stroke="#E0DDD5" stroke-width="3" />
            <path d="M240 85 L270 50" stroke="#0D1B2A" stroke-width="3" stroke-linecap="round" />
            <circle cx="240" cy="85" r="3" fill="#0D1B2A" />
          </svg>

          <!-- Slide 3, bids -->
          <svg v-else viewBox="0 0 320 320" class="relative w-[88%] h-[88%]" aria-hidden="true">
            <circle cx="160" cy="160" r="120" fill="#FFF0EE" opacity="0.6" />
            <g transform="rotate(-8 130 130)">
              <rect
                x="60"
                y="80"
                width="160"
                height="80"
                rx="16"
                fill="white"
                stroke="#E0DDD5"
                stroke-width="2"
              />
              <circle cx="80" cy="105" r="11" fill="#F5EDD4" />
              <rect x="100" y="98" width="60" height="6" rx="3" fill="#3A4A5C" />
              <rect x="100" y="110" width="40" height="5" rx="2.5" fill="#7A8A9C" />
              <rect x="172" y="98" width="36" height="14" rx="4" fill="#F5EDD4" />
              <text
                x="190"
                y="109"
                font-size="10"
                fill="#8A7233"
                font-weight="700"
                text-anchor="middle"
              >
                12k
              </text>
            </g>
            <g transform="rotate(6 160 170)">
              <rect
                x="80"
                y="135"
                width="170"
                height="84"
                rx="16"
                fill="white"
                stroke="#E0DDD5"
                stroke-width="2"
              />
              <circle cx="100" cy="161" r="12" fill="#E1F5EE" />
              <rect x="122" y="153" width="68" height="6" rx="3" fill="#3A4A5C" />
              <rect x="122" y="165" width="46" height="5" rx="2.5" fill="#7A8A9C" />
              <rect x="200" y="153" width="38" height="14" rx="4" fill="#E1F5EE" />
              <text
                x="219"
                y="164"
                font-size="10"
                fill="#1D9E75"
                font-weight="700"
                text-anchor="middle"
              >
                15k
              </text>
            </g>
            <g>
              <rect
                x="70"
                y="200"
                width="180"
                height="88"
                rx="18"
                fill="white"
                stroke="#E85D4A"
                stroke-width="3"
              />
              <circle cx="92" cy="228" r="13" fill="#FFF0EE" />
              <rect x="114" y="220" width="74" height="7" rx="3.5" fill="#0A0F1A" />
              <rect x="114" y="234" width="52" height="6" rx="3" fill="#7A8A9C" />
              <rect x="198" y="219" width="42" height="16" rx="5" fill="#E85D4A" />
              <text
                x="219"
                y="232"
                font-size="11"
                fill="white"
                font-weight="800"
                text-anchor="middle"
              >
                10k
              </text>
              <circle cx="232" cy="200" r="14" fill="#E85D4A" />
              <path
                d="M226 200 L230 204 L238 195"
                stroke="white"
                stroke-width="3"
                fill="none"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </g>
          </svg>
        </div>

        <!-- Copy -->
        <div class="text-center max-w-md">
          <div
            :class="[
              'text-[10px] font-bold tracking-[0.2em] mb-2',
              s.tone === 'gold' && 'text-cui-accent-deep',
              s.tone === 'teal' && 'text-cui-slate',
              s.tone === 'coral' && 'text-cui-accent',
            ]"
          >
            {{ s.eyebrow }}
          </div>
          <h1
            class="font-display text-3xl font-bold text-cui-ink leading-[1.1] whitespace-pre-line"
          >
            {{ s.title }}
          </h1>
          <p class="text-sm text-cui-body mt-4 leading-relaxed">{{ s.body }}</p>
        </div>
      </section>
    </div>

    <!-- Pagination dots + primary action + secondary link -->
    <footer
      class="px-6 pt-4 flex flex-col items-center gap-5"
      style="padding-bottom: max(1.5rem, env(safe-area-inset-bottom))"
    >
      <div class="flex gap-1.5">
        <span
          v-for="(_, i) in slides"
          :key="i"
          :class="[
            'h-1.5 rounded-full transition-all duration-300',
            i === index ? 'w-7 bg-cui-accent' : 'w-1.5 bg-cui-line',
          ]"
        />
      </div>

      <button
        type="button"
        class="w-full max-w-md bg-cui-accent text-white rounded-btn py-3.5 text-base font-bold transition-transform active:scale-[0.99] hover:bg-cui-accent-deep"
        @click="next"
      >
        {{ nextLabel }}
      </button>

      <button
        type="button"
        class="text-xs font-bold text-cui-mute hover:text-cui-ink -mt-2"
        @click="finish()"
      >
        I already have an account
      </button>
    </footer>
  </main>
</template>
