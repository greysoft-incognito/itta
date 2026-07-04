<script setup lang="ts">
import { RouterLink } from 'vue-router';
import NavCountBadge from '@/components/ui/NavCountBadge.vue';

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
        <!-- Route goes to /rentals (browse / discovery), NOT /client/rentals
             (the user's active rentals); Orders carries the in-flight ones. -->
        <span class="relative w-14 h-14 grid place-items-center">
          <img
            src="/icons/rentals_icon_transparent.png"
            alt=""
            class="w-14 h-14 object-contain"
          />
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
        <span class="relative w-14 h-14 grid place-items-center">
          <img
            src="/icons/wishlist_icon_transparent.png"
            alt=""
            class="w-14 h-14 object-contain"
          />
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
