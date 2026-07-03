<script setup lang="ts">
import { RouterLink } from 'vue-router';
import { storeToRefs } from 'pinia';
import AppLogo from '@/components/ui/AppLogo.vue';
import IconBag from '@/components/icons/IconBag.vue';
import NavCountBadge from '@/components/ui/NavCountBadge.vue';
import NotificationsBell from '@/components/layout/NotificationsBell.vue';
import { useCartStore } from '@/stores/cart';

// Cart line count — persisted to localStorage, so the badge survives reloads
// and tab suspends. Reactive via storeToRefs so the badge updates the
// instant a product is added from anywhere in the app.
const cart = useCartStore();
const { count: cartCount } = storeToRefs(cart);
</script>

<template>
  <header
    class="px-5 pb-1 flex items-center justify-between bg-white"
    style="padding-top: max(0.75rem, env(safe-area-inset-top))"
  >
    <AppLogo tone="dark" :height="32" />

    <!-- Action chips. Cart sits before notifications because the shopping
         action is the more frequent destination on a marketplace home;
         the bell stays in its conventional last-on-the-right slot. -->
    <div class="flex items-center gap-1.5">
      <RouterLink
        to="/cart"
        class="relative w-9 h-9 grid place-items-center text-cui-ink hover:text-cui-accent transition-colors"
        aria-label="Cart"
      >
        <IconBag :size="24" />
        <NavCountBadge :count="cartCount" tone="coral" />
      </RouterLink>
      <NotificationsBell />
    </div>
  </header>
</template>
