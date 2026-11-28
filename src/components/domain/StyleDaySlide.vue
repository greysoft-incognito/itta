<script setup lang="ts">
// One slide of the marketplace Style Day banner: a single event style with
// its price drop, how many tailors are sewing it and the live countdown.
// Pure (everything comes in as props) so the admin editor can render the same
// slide as its preview. The banner's look follows the event's `template`.
//
// Visual language is the home flash-sale banner's: full-bleed brand colour,
// display-font headline, frosted chips, a tilted photo card with a depth
// layer behind it.
import { computed } from 'vue';
import { RouterLink } from 'vue-router';
import { formatNaira } from '@/utils/format';
import { countdownParts, discountPercent, tailorCountLabel } from '@/utils/style-event';
import type { StyleEvent, StyleEventStyle, StyleEventTemplate } from '@/types/style-event';

interface Props {
  event: Pick<StyleEvent, 'id' | 'title' | 'tagline' | 'template' | 'endsAt'>;
  /** The event style to show. (`style` itself is a reserved attribute.) */
  item: Pick<
    StyleEventStyle,
    'id' | 'title' | 'imageUrl' | 'originalPrice' | 'eventPrice' | 'participantCount'
  >;
  /** Current time in ms, from the parent's clock. */
  now: number;
  /** Admin preview: render the slide without making it a link. */
  preview?: boolean;
}
const props = withDefaults(defineProps<Props>(), { preview: false });

const TEMPLATE_BG: Record<StyleEventTemplate, string> = {
  indigo: 'linear-gradient(135deg, #4f46e5 0%, #4338ca 55%, #3730a3 100%)',
  midnight: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 60%, #312e81 100%)',
  gold: 'linear-gradient(135deg, #92400e 0%, #b45309 50%, #d97706 100%)',
};
// Colour of the discount pill's text and the depth card, per template.
const TEMPLATE_ACCENT: Record<StyleEventTemplate, string> = {
  indigo: '#4f46e5',
  midnight: '#1e1b4b',
  gold: '#b45309',
};

const background = computed(() => TEMPLATE_BG[props.event.template] ?? TEMPLATE_BG.indigo);
const accent = computed(() => TEMPLATE_ACCENT[props.event.template] ?? TEMPLATE_ACCENT.indigo);
const percent = computed(() => discountPercent(props.item));
const time = computed(() => countdownParts(props.event.endsAt, props.now));
const pad = (n: number) => String(n).padStart(2, '0');

const units = computed(() => {
  const t = time.value;
  // Drop the days box once under a day so the seconds get room to tick.
  const all = [
    { key: 'd', value: t.days, label: 'days' },
    { key: 'h', value: t.hours, label: 'hrs' },
    { key: 'm', value: t.minutes, label: 'min' },
    { key: 's', value: t.seconds, label: 'sec' },
  ];
  return t.days > 0 ? all : all.slice(1);
});
</script>

<template>
  <component
    :is="preview ? 'div' : RouterLink"
    :to="preview ? undefined : `/style-day/${event.id}/${item.id}`"
    class="relative block overflow-hidden text-white"
    :style="{ background }"
    :aria-label="preview ? undefined : `${event.title}: ${item.title}`"
  >
    <!-- Soft light bloom behind the photo, so the card lifts off the colour. -->
    <div
      class="absolute -right-10 -top-12 w-56 h-56 rounded-full pointer-events-none"
      style="background: radial-gradient(circle, rgba(255, 255, 255, 0.22) 0%, transparent 65%)"
      aria-hidden="true"
    />

    <div class="relative flex items-stretch gap-3 px-5 pt-4 pb-3">
      <div class="flex-1 min-w-0 flex flex-col">
        <div class="flex items-center gap-1.5">
          <span
            class="text-[10px] leading-none font-semibold tracking-[0.18em] uppercase px-2 py-1 rounded-full bg-white/[0.18] truncate"
          >
            {{ event.title }}
          </span>
          <span
            v-if="percent > 0"
            class="shrink-0 text-[11px] leading-none font-bold px-2 py-1 rounded-full bg-white tabular-nums"
            :style="{ color: accent }"
          >
            -{{ percent }}%
          </span>
        </div>

        <h3 class="font-display text-[22px] font-bold leading-[1.1] mt-2 line-clamp-2">
          {{ item.title }}
        </h3>

        <div class="flex items-baseline gap-2 mt-1.5">
          <span class="text-lg font-bold tabular-nums">{{ formatNaira(item.eventPrice) }}</span>
          <span
            v-if="item.originalPrice > item.eventPrice"
            class="text-xs text-white/60 line-through tabular-nums"
          >
            {{ formatNaira(item.originalPrice) }}
          </span>
        </div>

        <div class="mt-auto pt-2 flex items-center gap-1.5 text-xs font-medium text-white/90">
          <svg
            viewBox="0 0 24 24"
            class="w-3.5 h-3.5 shrink-0 fill-none stroke-current"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" />
            <circle cx="9" cy="7" r="4" />
            <path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75" />
          </svg>
          <span class="truncate">{{ tailorCountLabel(item.participantCount) }}</span>
        </div>
      </div>

      <!-- Photo card with a depth layer, tilted like the flash-sale tags. -->
      <div class="relative shrink-0 w-[104px] h-[132px] mr-1">
        <div
          class="absolute inset-0 rounded-[16px] rotate-[7deg] translate-x-1.5 translate-y-1 bg-white/25"
        />
        <div
          class="absolute inset-0 rounded-[16px] -rotate-[4deg] overflow-hidden shadow-xl ring-2 ring-white/90 bg-white/20"
        >
          <img
            v-if="item.imageUrl"
            :src="item.imageUrl"
            alt=""
            loading="lazy"
            class="w-full h-full object-cover object-top"
          />
        </div>
      </div>
    </div>

    <!-- Countdown strip. -->
    <div class="relative flex items-center gap-2 px-5 pb-4">
      <span class="text-[11px] font-medium text-white/80">
        {{ time.ended ? 'This event has ended' : 'Ends in' }}
      </span>
      <div v-if="!time.ended" class="flex items-center gap-1" role="timer">
        <span
          v-for="u in units"
          :key="u.key"
          class="min-w-[38px] px-1.5 py-1 rounded-lg bg-white/[0.16] text-center leading-none"
        >
          <span class="block text-sm font-bold tabular-nums">{{ pad(u.value) }}</span>
          <span class="block text-[8px] uppercase tracking-wider text-white/70 mt-0.5">
            {{ u.label }}
          </span>
        </span>
      </div>
      <span
        v-if="!preview"
        class="ml-auto shrink-0 inline-flex items-center gap-1 text-xs font-bold bg-white rounded-full pl-3 pr-2 py-1.5"
        :style="{ color: accent }"
      >
        View
        <svg
          viewBox="0 0 24 24"
          class="w-3 h-3 fill-none stroke-current"
          stroke-width="3"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <polyline points="9 6 15 12 9 18" />
        </svg>
      </span>
    </div>
  </component>
</template>
