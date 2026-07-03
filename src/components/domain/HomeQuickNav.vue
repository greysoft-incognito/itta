<script setup lang="ts">
import { RouterLink } from 'vue-router';
import NavCountBadge from '@/components/ui/NavCountBadge.vue';
import IconHeart from '@/components/icons/IconHeart.vue';

// Quick-nav grid sits under the hero. Five tiles: Rewards · Rentals ·
// Shortlist · Wishlist · Sizes. Orders moved out of here entirely —
// the bottom nav's Orders tab is the canonical destination, no point
// duplicating it as a tile. Rentals takes the position the orders
// tile used to occupy.
interface Props {
  rewardsCount?: number;
  // activeRentals removed — the rentals tile now routes to the browse
  // surface (/rentals), not the user's active list (/client/rentals).
  // Active-rentals count is carried on the Orders tab.
  shortlistCount?: number;
  wishlistCount?: number;
  measurementsMissing?: number;
}
withDefaults(defineProps<Props>(), {
  rewardsCount: 0,
  shortlistCount: 0,
  wishlistCount: 0,
  measurementsMissing: 0,
});
</script>

<template>
  <section class="bg-white pt-3">
    <div class="px-5 pb-3 grid grid-cols-5 gap-2">
      <RouterLink to="/rewards" class="home-nav-tile" aria-label="Rewards">
        <span class="relative w-14 h-14 grid place-items-center">
          <img
            src="/icons/reward_icon_transparent.png"
            alt=""
            class="w-14 h-14 object-contain"
          />
          <NavCountBadge :count="rewardsCount" tone="coral" />
        </span>
        <span class="home-nav-label">Rewards</span>
      </RouterLink>
      <RouterLink to="/rentals" class="home-nav-tile" aria-label="Rentals">
        <span class="home-nav-icon bg-cui-accent/10 text-cui-accent relative">
          <!-- Calendar / date-window glyph — matches the rental concept
               (a booked window). Stroke 1.7 to read clearly inside the
               coloured tile at this small size.
               Route goes to /rentals (browse / discovery), NOT
               /client/rentals (the user's active rentals). The orders
               surface already carries the user's in-flight rentals;
               this tile is for finding things to rent. -->
          <svg
            viewBox="0 0 24 24"
            class="w-5 h-5 stroke-current fill-none"
            stroke-width="1.7"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <rect x="3" y="5" width="18" height="16" rx="2.2" />
            <line x1="3" y1="10" x2="21" y2="10" />
            <line x1="8" y1="3" x2="8" y2="7" />
            <line x1="16" y1="3" x2="16" y2="7" />
          </svg>
        </span>
        <span class="home-nav-label">Rentals</span>
      </RouterLink>
      <RouterLink to="/client/shortlist" class="home-nav-tile" aria-label="Shortlist">
        <span class="relative w-14 h-14 grid place-items-center">
          <img
            src="/icons/shortlist_icon_transparent.png"
            alt=""
            class="w-14 h-14 object-contain"
          />
          <NavCountBadge :count="shortlistCount" tone="coral" />
        </span>
        <span class="home-nav-label">Shortlist</span>
      </RouterLink>
      <RouterLink to="/client/wishlist" class="home-nav-tile" aria-label="Wishlist">
        <span class="home-nav-icon bg-cui-accent/10 text-cui-accent relative">
          <IconHeart :size="20" />
          <NavCountBadge :count="wishlistCount" tone="coral" />
        </span>
        <span class="home-nav-label">Wishlist</span>
      </RouterLink>
      <RouterLink
        to="/client/profile/measurements"
        class="home-nav-tile"
        aria-label="Measurements"
      >
        <span class="relative w-14 h-14 grid place-items-center">
          <img
            src="/icons/sizes_icon_transparent_256.png"
            alt=""
            class="w-14 h-14 object-contain"
          />
          <NavCountBadge :count="measurementsMissing" tone="gold" />
        </span>
        <span class="home-nav-label">Sizes</span>
      </RouterLink>
    </div>
  </section>
</template>
