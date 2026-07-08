<script setup lang="ts">
import { RouterLink } from 'vue-router';
import NavCountBadge from '@/components/ui/NavCountBadge.vue';
import IconHeart from '@/components/icons/IconHeart.vue';
import IconMessage from '@/components/icons/IconMessage.vue';
import IconRuler from '@/components/icons/IconRuler.vue';

interface Props {
  wishlistCount?: number;
  postCount?: number;
  measurementPct?: number;
}
const props = withDefaults(defineProps<Props>(), {
  wishlistCount: 0,
  postCount: 0,
  measurementPct: 0,
});

// 6 standard measurement zones; show how many are still missing as a badge.
const measurementsMissing = () =>
  Math.max(0, 6 - Math.round((props.measurementPct / 100) * 6));
</script>

<template>
  <!-- Quick nav, 4 tiles. Orders intentionally absent — the "My orders"
       stage strip above is the dedicated entry point for that surface. -->
  <div class="px-5 pt-4 pb-5 grid grid-cols-4 gap-2 bg-white">
    <RouterLink to="/purchases" class="home-nav-tile" aria-label="Marketplace purchases">
      <span class="home-nav-icon bg-cui-accent/10 text-cui-accent relative">
        <svg
          viewBox="0 0 24 24"
          class="w-5 h-5 stroke-current fill-none"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z" />
          <line x1="3" y1="6" x2="21" y2="6" />
          <path d="M16 10a4 4 0 01-8 0" />
        </svg>
      </span>
      <span class="home-nav-label">Purchases</span>
    </RouterLink>
    <RouterLink to="/client/wishlist" class="home-nav-tile" aria-label="Wishlist">
      <span class="home-nav-icon bg-cui-accent/10 text-cui-accent relative">
        <IconHeart :size="20" />
        <NavCountBadge :count="wishlistCount" tone="coral" />
      </span>
      <span class="home-nav-label">Wishlist</span>
    </RouterLink>
    <RouterLink to="/client/my-requests" class="home-nav-tile" aria-label="Your sew requests">
      <span class="home-nav-icon bg-cui-accent/10 text-cui-accent relative">
        <IconMessage :size="20" />
        <NavCountBadge :count="postCount" tone="navy" />
      </span>
      <span class="home-nav-label">My requests</span>
    </RouterLink>
    <RouterLink
      to="/client/profile/measurements"
      class="home-nav-tile"
      aria-label="Measurements"
    >
      <span class="home-nav-icon bg-cui-accent/10 text-cui-accent relative">
        <IconRuler :size="20" />
        <NavCountBadge :count="measurementsMissing()" tone="gold" />
      </span>
      <span class="home-nav-label">Sizes</span>
    </RouterLink>
  </div>
</template>
