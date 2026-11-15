<script setup lang="ts">
// Home entry point to the Diaspora market (`/diaspora`).
//
// Built from the same parts as the rest of the home page so it reads as one
// of its rails rather than a bolted-on banner: the standard section header
// (title + accent link), then two photographic tiles in the DesignCard
// idiom (18px radius, full-bleed photo, ink gradient, display-font title).
// One tile per season, each deep-linking its tab on the market page.
//
// Photos are bundled (src/assets/diaspora, sources in its README) so the
// tiles never wait on a third-party CDN.
import { RouterLink } from 'vue-router';
import winterTile from '@/assets/diaspora/winter-tile.jpeg';
import summerTile from '@/assets/diaspora/summer-tile.jpeg';

const TILES = [
  {
    season: 'winter',
    label: 'Winter',
    title: 'Coats & layers',
    sub: 'Lined, warm, made to measure',
    image: winterTile,
    // Keeps the faces in frame when the tall photo is cropped to the tile.
    position: '60% 30%',
  },
  {
    season: 'summer',
    label: 'Summer',
    title: 'Light & bright',
    sub: 'Ankara, linen, easy kaftans',
    image: summerTile,
    position: '50% 35%',
  },
] as const;
</script>

<template>
  <section class="page-section pb-4">
    <div class="itta-section !pb-1">
      <h2 class="itta-section-title">Diaspora market</h2>
      <RouterLink to="/diaspora" class="itta-section-link">Explore ›</RouterLink>
    </div>
    <p class="px-5 pb-3 text-xs text-cui-mute leading-snug">
      Living abroad? Sewn in Nigeria, shipped to your door.
    </p>

    <div class="px-5 grid grid-cols-2 gap-3">
      <RouterLink
        v-for="t in TILES"
        :key="t.season"
        :to="{ path: '/diaspora', query: { season: t.season } }"
        class="relative h-[230px] rounded-[18px] overflow-hidden bg-cui-panel block transition-transform hover:scale-[1.02]"
        :aria-label="`${t.label} designs in the Diaspora market`"
      >
        <img
          :src="t.image"
          alt=""
          loading="lazy"
          class="absolute inset-0 w-full h-full object-cover"
          :style="{ objectPosition: t.position }"
        />

        <!-- Season chip, same frosted treatment as the card heart button. -->
        <span
          class="absolute top-3 left-3 z-10 inline-flex items-center gap-1 pl-1.5 pr-2 py-1 rounded-full bg-cui-ink/45 backdrop-blur text-white text-[10px] leading-none font-semibold tracking-[0.14em] uppercase"
        >
          <svg
            v-if="t.season === 'winter'"
            viewBox="0 0 24 24"
            class="w-3 h-3 stroke-current fill-none"
            stroke-width="2.2"
            stroke-linecap="round"
            aria-hidden="true"
          >
            <line x1="12" y1="2" x2="12" y2="22" />
            <line x1="3.3" y1="7" x2="20.7" y2="17" />
            <line x1="3.3" y1="17" x2="20.7" y2="7" />
          </svg>
          <svg
            v-else
            viewBox="0 0 24 24"
            class="w-3 h-3 stroke-current fill-none"
            stroke-width="2.2"
            stroke-linecap="round"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="4" />
            <path
              d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"
            />
          </svg>
          {{ t.label }}
        </span>

        <!-- Text overlay: the DesignCard gradient, confined to the lower
             part of the tile so the photo carries the rest. -->
        <div
          class="absolute inset-x-0 bottom-0 z-10 pt-10 px-3.5 pb-3 bg-gradient-to-b from-[#0f172a]/0 via-[#0f172a]/55 to-[#0f172a]/90"
        >
          <h3
            class="font-display text-[17px] font-bold text-white leading-tight"
            style="text-shadow: 0 2px 8px rgba(0, 0, 0, 0.5)"
          >
            {{ t.title }}
          </h3>
          <div class="flex items-end justify-between gap-2 mt-0.5">
            <span class="text-xs text-white/80 leading-snug">{{ t.sub }}</span>
            <span
              class="shrink-0 w-6 h-6 rounded-full bg-white grid place-items-center text-cui-accent"
            >
              <svg
                viewBox="0 0 24 24"
                class="w-3.5 h-3.5 fill-none stroke-current"
                stroke-width="3"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <polyline points="9 6 15 12 9 18" />
              </svg>
            </span>
          </div>
        </div>
      </RouterLink>
    </div>
  </section>
</template>
