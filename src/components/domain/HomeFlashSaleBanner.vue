<script setup lang="ts">
// Homepage flash-sale banner inspired by AliExpress's "BrandDay" treatment.
//
// Anatomy (top → bottom):
//   - "Sale Ends: …" countdown caption.
//   - A single headline slot that vertical-rotates between three CTAs
//     ("SHOP NOW", "Shop styles worry-free", "Style Day") every ~3.2s.
//   - A right-side decorative graphic (placeholder SVG — swap for a
//     designed PNG later, like the CTA icons are being done).
//   - A horizontally-scrollable strip of three sale product cards.
//
// The whole banner is a single tap target; the inner product cards
// inherit the click (they don't carry their own routes here — they're a
// preview of what the sale page contains, the user taps once to land).
import { computed, h, onBeforeUnmount, onMounted, ref } from 'vue';
import { RouterLink } from 'vue-router';
import { formatNairaParts } from '@/utils/format';
import AppSkeleton from '@/components/ui/AppSkeleton.vue';

// White circular chip with a blue chevron — the small `›` glyph that sits
// at the end of each headline. Same render in all three slots, so it's
// expressed once as a functional component and dropped into the template
// wherever it belongs (which differs per headline — see the worry-free
// layout, where the chip sits inline with the *second* line).
const ChipArrow = () =>
  h(
    'span',
    {
      class: 'shrink-0 w-6 h-6 rounded-full bg-white grid place-items-center chip-arrow-pulse',
      style: 'color: #2070ff',
    },
    [
      h(
        'svg',
        {
          viewBox: '0 0 24 24',
          class: 'w-3.5 h-3.5',
          fill: 'none',
          stroke: 'currentColor',
          'stroke-width': '3',
          'stroke-linecap': 'round',
          'stroke-linejoin': 'round',
          'aria-hidden': 'true',
        },
        [h('polyline', { points: '9 6 15 12 9 18' })],
      ),
    ],
  );

export interface FlashSaleProduct {
  id: string;
  name: string;
  price: number;
  imageUrl: string;
}

interface Props {
  to?: string;
  products?: FlashSaleProduct[];
  /**
   * Set true while the parent is fetching products. The strip shows skeleton
   * mini-cards sized to match the real card so the banner height doesn't
   * shift when data lands.
   */
  loading?: boolean;
  /**
   * ISO datetime when the sale ends. Source of truth is the
   * `flash-sale-weekend` collection's `expiresAt`. When absent, the banner
   * falls back to `hoursUntilEnd` so it still renders during a backend
   * outage / before the home has fetched the collection.
   */
  expiresAt?: string;
  /** Fallback duration (hours from now) when `expiresAt` isn't provided. */
  hoursUntilEnd?: number;
}
const props = withDefaults(defineProps<Props>(), {
  to: '/c/flash-sale-weekend',
  products: () => [],
  loading: false,
  expiresAt: undefined,
  hoursUntilEnd: 36,
});

// Three rotating headlines, vertical "slot machine" rise.
const headlines = ['shop-now', 'worry-free', 'style-day'] as const;
type Headline = (typeof headlines)[number];
const headlineIdx = ref(0);
const currentHeadline = computed<Headline>(
  () => headlines[headlineIdx.value % headlines.length]!,
);
let headlineTimer = 0;
onMounted(() => {
  headlineTimer = window.setInterval(() => {
    headlineIdx.value = (headlineIdx.value + 1) % headlines.length;
  }, 3200);
});
onBeforeUnmount(() => {
  if (headlineTimer) window.clearInterval(headlineTimer);
  if (tickTimer) window.clearInterval(tickTimer);
});

// ─── Countdown ─────────────────────────────────────────────────────────
// The end-time is either `expiresAt` from the collection (truth) or a
// derived `hoursUntilEnd`-from-now fallback. We lock the fallback at
// mount time so it stays stable across re-renders rather than drifting
// every reactive tick.
const fallbackEnd = (() => {
  const d = new Date();
  d.setHours(d.getHours() + props.hoursUntilEnd);
  return d.toISOString();
})();
const endIso = computed(() => props.expiresAt ?? fallbackEnd);

// Live tick — drives the remaining-time ticker. Stops at zero rather than
// going negative so an expired sale reads "Ended" rather than "−1h …".
const now = ref(Date.now());
let tickTimer = 0;
onMounted(() => {
  tickTimer = window.setInterval(() => {
    now.value = Date.now();
  }, 1000);
});

const msRemaining = computed(() => {
  const ms = new Date(endIso.value).getTime() - now.value;
  return ms > 0 ? ms : 0;
});

const isEnded = computed(() => msRemaining.value === 0);

// Compact remaining-time ticker. Days/hours format when above a day,
// hours/minutes/seconds when under. Reads "ENDS IN ..." over the banner.
const remainingLabel = computed(() => {
  if (isEnded.value) return 'Ended';
  const total = Math.floor(msRemaining.value / 1000);
  const days = Math.floor(total / 86400);
  const hours = Math.floor((total % 86400) / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  if (days >= 1) return `${days}d ${hours}h`;
  if (hours >= 1) return `${hours}h ${String(minutes).padStart(2, '0')}m`;
  return `${minutes}m ${String(seconds).padStart(2, '0')}s`;
});

// Absolute "Sale Ends: Jun 27, 07:59 WAT" stamp. Derived from the same
// `endIso` so the two labels are always consistent.
const saleEndsLabel = computed(() => {
  const d = new Date(endIso.value);
  const months = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ];
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${months[d.getMonth()]} ${d.getDate()}, ${hh}:${mm} WAT`;
});
</script>

<template>
  <RouterLink
    :to="to"
    class="block section-gap relative overflow-hidden text-white"
    style="background: #2070ff"
  >
    <!-- Headline / countdown / side decoration. -->
    <div class="relative px-5 pt-2.5 pb-2.5">
      <!-- Decorative graphic. Two stacked price-tags + lightning bolt for
           the "flash" idiom. Pure CSS — scales cleanly across devices, no
           PNG to author. The back tag is rotated the opposite way and
           slightly darker to suggest depth without colour noise. -->
      <div
        class="absolute right-1 top-1/2 -translate-y-1/2 z-0 pointer-events-none w-28 h-28"
        aria-hidden="true"
      >
        <!-- Back tag — depth layer. -->
        <div
          class="absolute right-1 top-3 w-[62px] h-[84px] rounded-[14px] bg-gold-dark/80 rotate-[12deg] shadow-md"
        />

        <!-- Front tag. -->
        <div
          class="absolute right-3 top-0 w-[68px] h-[92px] rounded-[16px] shadow-xl -rotate-[5deg] flex flex-col items-center pt-2.5"
          style="background: linear-gradient(150deg, #f0c860 0%, #d4a634 100%)"
        >
          <!-- Hole-punch dot at the top. -->
          <div class="w-[6px] h-[6px] rounded-full bg-white/40" />
          <!-- Subtle highlight line across the top. -->
          <div class="absolute top-2.5 inset-x-3 h-px bg-white/25 rounded-full" />
          <!-- Mini caption + lightning bolt. -->
          <div class="text-[8.5px] font-bold tracking-[0.18em] mt-2" style="color: #ea0834">
            FLASH
          </div>
          <svg
            class="mt-1.5 w-8 h-10"
            viewBox="0 0 24 24"
            fill="currentColor"
            style="color: #ea0834"
            aria-hidden="true"
          >
            <path d="M13 2L4.5 13.5h6L9 22l9-12.5h-6L13 2z" />
          </svg>
        </div>

        <!-- Accent sparkle — one element, intentional. -->
        <div
          class="absolute -top-1 right-16 w-2 h-2 rotate-45"
          style="background: rgba(255, 255, 255, 0.85); clip-path: polygon(50% 0,60% 40%,100% 50%,60% 60%,50% 100%,40% 60%,0 50%,40% 40%)"
        />
      </div>

      <!-- Countdown caption: absolute end-time + live remaining ticker.
           Two-part layout puts the "when" on the left and a coral pulse
           chip with the live time on the right of the same line. -->
      <div class="relative z-10 flex items-center gap-2">
        <span class="text-[11px] font-semibold text-white/95">
          Sale ends · {{ saleEndsLabel }}
        </span>
        <span
          v-if="!isEnded"
          class="text-[9px] font-bold tracking-[0.12em] uppercase px-1.5 py-0.5 rounded-md tabular-nums flash-pulse"
          style="background: rgba(255, 255, 255, 0.18); color: #ffe89a"
        >
          {{ remainingLabel }}
        </span>
        <span
          v-else
          class="text-[9px] font-bold tracking-[0.12em] uppercase px-1.5 py-0.5 rounded-md bg-white/15 text-white/70"
        >
          Ended
        </span>
      </div>

      <!-- Rotating headline slot. Fixed height so the slide doesn't bump
           sibling layout; <Transition mode="out-in"> + the .brand-rise
           keyframes below produce a vertical slot-machine effect.

           Each variant lays itself out so the ChipArrow sits next to the
           *last* visual line, never floating in the middle of a multi-line
           block. For "Shop styles / worry-free" that means the chip is
           inline with "worry-free" specifically. -->
      <div class="relative z-10 mt-2 h-14 overflow-hidden">
        <Transition name="brand-rise" mode="out-in">
          <div :key="currentHeadline" class="absolute inset-0 flex items-center gap-2.5">
            <template v-if="currentHeadline === 'shop-now'">
              <span class="font-display text-[34px] font-bold tracking-tight leading-none">
                SHOP NOW
              </span>
              <ChipArrow />
            </template>
            <template v-else-if="currentHeadline === 'worry-free'">
              <div class="flex flex-col font-display text-[20px] font-bold leading-tight">
                <span>Shop styles</span>
                <span class="flex items-center gap-2.5">
                  <span>worry-free</span>
                  <ChipArrow />
                </span>
              </div>
            </template>
            <template v-else>
              <span class="font-display text-[34px] font-bold leading-none">
                Style<span class="italic text-gold ml-0.5">Day</span>
              </span>
              <ChipArrow />
            </template>
          </div>
        </Transition>
      </div>
    </div>

    <!-- Product strip. Narrower cards (~44% of viewport) so 2 sit comfortably
         in view and a 3rd peeks from the right edge, signalling scroll.
         Name + price both truncate so long copy never pushes the card wider.
         Skeleton mini-cards fill the strip during the initial fetch so the
         banner's height is stable — when data lands, only the inner text
         and image swap, no layout jump. -->
    <div
      v-if="loading || products.length"
      class="relative z-10 pb-2.5 px-3 flex gap-1 overflow-x-auto no-scrollbar"
    >
      <template v-if="loading && !products.length">
        <div
          v-for="i in 3"
          :key="`sk-${i}`"
          class="shrink-0 w-[44%] bg-white rounded-lg flex items-center gap-1.5 p-1 min-w-0"
        >
          <AppSkeleton w="w-12" h="h-12" rounded="md" />
          <div class="flex-1 min-w-0">
            <AppSkeleton w="w-3/4" h="h-3" />
            <AppSkeleton w="w-1/2" h="h-3.5" class="mt-1.5" />
          </div>
        </div>
      </template>
      <template v-else>
        <div
          v-for="p in products"
          :key="p.id"
          class="shrink-0 w-[44%] bg-white rounded-lg flex items-center gap-1.5 p-1 min-w-0"
        >
          <div class="w-12 h-12 rounded-lg bg-warm overflow-hidden shrink-0">
            <img
              :src="p.imageUrl"
              :alt="p.name"
              loading="lazy"
              class="w-full h-full object-cover"
            />
          </div>
          <div class="flex-1 min-w-0">
            <!-- Title uses a warm saddle-brown so it doesn't read as flat black
                 on the blue → white surface — matches the reference's tone. -->
            <div
              class="text-[12px] font-bold truncate"
              style="color: #8b5a2b"
              :title="p.name"
            >
              {{ p.name }}
            </div>
            <!-- `sale-hot` (vivid pink-leaning red) reserved for flash-sale
                 banners — catchier than the standard `sale` token used on
                 small product-card pills, fits the banner's energy. -->
            <div class="text-[13px] font-bold mt-0.5 tabular-nums truncate text-sale-hot">
              <span class="text-[10px] font-bold">{{ formatNairaParts(p.price).symbol }}</span>
              {{ formatNairaParts(p.price).amount }}
            </div>
          </div>
        </div>
      </template>
    </div>
  </RouterLink>
</template>

<style scoped>
/* Vertical slot-machine rise for the rotating headline. */
.brand-rise-enter-active,
.brand-rise-leave-active {
  transition:
    opacity 360ms cubic-bezier(0.4, 0, 0.2, 1),
    transform 360ms cubic-bezier(0.4, 0, 0.2, 1);
}
.brand-rise-enter-from {
  opacity: 0;
  transform: translateY(100%);
}
.brand-rise-leave-to {
  opacity: 0;
  transform: translateY(-100%);
}

/* Continuous zoom-in/zoom-out pulse on the chevron chip — draws the eye
   to the CTA. ~1.4s cycle, scaling between 1.0 and 1.18. */
@keyframes chip-zoom {
  0%,
  100% {
    transform: scale(1);
  }
  50% {
    transform: scale(1.18);
  }
}
.chip-arrow-pulse {
  animation: chip-zoom 0.9s ease-in-out infinite;
  transform-origin: center;
  will-change: transform;
}

/* Live-countdown chip pulse — slower, gentler than the chevron, so the
   eye is drawn to the urgency without it feeling frantic. */
@keyframes flash-pulse {
  0%,
  100% {
    opacity: 1;
    transform: scale(1);
  }
  50% {
    opacity: 0.78;
    transform: scale(1.03);
  }
}
.flash-pulse {
  animation: flash-pulse 1.6s ease-in-out infinite;
  transform-origin: center;
  will-change: transform, opacity;
}
</style>
