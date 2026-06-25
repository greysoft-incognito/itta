<script setup lang="ts">
import { RouterLink } from 'vue-router';
import NavCountBadge from '@/components/ui/NavCountBadge.vue';
import IconBox from '@/components/icons/IconBox.vue';
import IconHeart from '@/components/icons/IconHeart.vue';

interface Props {
  rewardsCount?: number;
  activeOrders?: number;
  shortlistCount?: number;
  wishlistCount?: number;
  measurementsMissing?: number;
}
withDefaults(defineProps<Props>(), {
  rewardsCount: 0,
  activeOrders: 0,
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
      <RouterLink to="/client/orders" class="home-nav-tile" aria-label="Orders">
        <span class="home-nav-icon bg-teal-light text-teal relative">
          <IconBox :size="20" />
          <NavCountBadge :count="activeOrders" tone="teal" />
        </span>
        <span class="home-nav-label">Orders</span>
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
        <span class="home-nav-icon bg-coral-light text-coral relative">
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
