<script setup lang="ts">
// Conditional dashboard banners: KYC nudge, Itta Plus upsell, active rentals
// quick-link, shortlisted bids. Each renders only when its trigger condition
// is met; the parent passes those flags as props so this stays presentational.
import { RouterLink } from 'vue-router';

type BannerKind = 'kyc' | 'plus' | 'rentals' | 'shortlist';

interface Props {
  needsKycNudge?: boolean;
  needsPlusUpsell?: boolean;
  rentalsActiveCount?: number;
  shortlistedCount?: number;
  /** Which rows this instance renders, lets the profile page split the
   *  rows across sections. Defaults to all four. */
  include?: BannerKind[];
}
const props = withDefaults(defineProps<Props>(), {
  needsKycNudge: false,
  needsPlusUpsell: false,
  rentalsActiveCount: 0,
  shortlistedCount: 0,
  include: () => ['kyc', 'plus', 'rentals', 'shortlist'],
});
const has = (k: BannerKind) => props.include.includes(k);
</script>

<template>
  <div class="divide-y divide-cui-line">
    <!-- KYC verify nudge. Shown until the user moves off tier 0. Warn-amber
       (pending semantic) so it reads as "needs attention" without alarm. -->
    <RouterLink
      v-if="has('kyc') && needsKycNudge"
      to="/settings/verification"
      class="px-5 py-3.5 bg-cui-warn/5 hover:bg-cui-warn/10 transition-colors flex items-center gap-3"
    >
      <span class="w-9 h-9 grid place-items-center flex-shrink-0 text-cui-warn">
        <svg
          viewBox="0 0 24 24"
          class="w-4 h-4 stroke-cui-warn fill-none"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        </svg>
      </span>
      <div class="flex-1 min-w-0">
        <div class="text-sm font-bold text-cui-ink">Verify your identity</div>
        <div class="text-xs text-cui-mute mt-0.5">
          Unlock payouts, premium designs, and Pro listings.
        </div>
      </div>
      <span class="text-xs font-bold text-cui-warn">›</span>
    </RouterLink>

    <!-- Itta Plus upsell. Accent so it reads as a perk, not a warning. -->
    <RouterLink
      v-if="has('plus') && needsPlusUpsell"
      to="/settings/subscription"
      class="px-5 py-3.5 bg-cui-accent/5 hover:bg-cui-accent/10 transition-colors flex items-center gap-3"
    >
      <span class="w-9 h-9 grid place-items-center flex-shrink-0 text-cui-accent">
        <svg viewBox="0 0 24 24" class="w-4 h-4 fill-cui-accent" aria-hidden="true">
          <polygon points="12 2 15 9 22 10 17 15 18 22 12 19 6 22 7 15 2 10 9 9 12 2" />
        </svg>
      </span>
      <div class="flex-1 min-w-0">
        <div class="text-sm font-bold text-cui-ink">Try Itta Plus</div>
        <div class="text-xs text-cui-mute mt-0.5">
          Premium designs, priority tailors, lower fees.
        </div>
      </div>
      <span class="text-xs font-bold text-cui-accent">›</span>
    </RouterLink>

    <!-- My rentals quick-link. Only shows when the user has at least one
       booking, otherwise the entry point is the Bridal rentals card
       on the home page. -->
    <RouterLink
      v-if="has('rentals') && rentalsActiveCount > 0"
      to="/client/rentals"
      class="px-5 py-3.5 bg-cui-accent/5 hover:bg-cui-accent/10 transition-colors flex items-center gap-3"
    >
      <span class="w-9 h-9 grid place-items-center flex-shrink-0 text-cui-accent">
        <svg
          viewBox="0 0 24 24"
          class="w-4 h-4 stroke-current fill-none"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <rect x="3" y="4" width="18" height="18" rx="2" />
          <line x1="16" y1="2" x2="16" y2="6" />
          <line x1="8" y1="2" x2="8" y2="6" />
          <line x1="3" y1="10" x2="21" y2="10" />
        </svg>
      </span>
      <div class="flex-1 min-w-0">
        <div class="text-sm font-bold text-cui-ink">My rentals</div>
        <div class="text-xs text-cui-mute mt-0.5">
          {{ rentalsActiveCount }} active booking{{ rentalsActiveCount === 1 ? '' : 's' }}
        </div>
      </div>
      <span
        class="text-xs font-medium bg-cui-accent text-white px-2 py-0.5 rounded-md tabular-nums"
      >
        {{ rentalsActiveCount }}
      </span>
    </RouterLink>

    <!-- Shortlisted bids, edge-to-edge strip with a subtle accent tint. -->
    <RouterLink
      v-if="has('shortlist') && shortlistedCount > 0"
      to="/client/shortlist"
      class="px-5 py-3.5 bg-cui-accent/5 hover:bg-cui-accent/10 transition-colors flex items-center gap-3"
    >
      <span class="w-9 h-9 grid place-items-center flex-shrink-0 text-cui-accent">
        <svg viewBox="0 0 24 24" class="w-4 h-4 fill-cui-accent" aria-hidden="true">
          <path
            d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01z"
          />
        </svg>
      </span>
      <div class="flex-1 min-w-0">
        <div class="text-sm font-bold text-cui-ink">Shortlisted bids</div>
        <div class="text-xs text-cui-mute mt-0.5">
          {{ shortlistedCount }} tailor{{ shortlistedCount === 1 ? '' : 's' }} you're chatting with
        </div>
      </div>
      <span
        class="text-xs font-medium bg-cui-accent text-white px-2 py-0.5 rounded-md tabular-nums"
      >
        {{ shortlistedCount }}
      </span>
    </RouterLink>
  </div>
</template>
