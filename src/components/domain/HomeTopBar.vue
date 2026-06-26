<script setup lang="ts">
import { computed } from 'vue';
import { RouterLink } from 'vue-router';
import { storeToRefs } from 'pinia';
import { useRequest } from '@/services/alova';
import AppLogo from '@/components/ui/AppLogo.vue';
import IconBag from '@/components/icons/IconBag.vue';
import IconBell from '@/components/icons/IconBell.vue';
import NavCountBadge from '@/components/ui/NavCountBadge.vue';
import { notificationsApi } from '@/services/api/notifications';
import { useCartStore } from '@/stores/cart';

const { data: unreadRes } = useRequest(() => notificationsApi.unreadCount(), {
  immediate: true,
  initialData: { unread: 0 },
});
const unread = computed(() => unreadRes.value?.unread ?? 0);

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
        class="relative w-9 h-9 grid place-items-center text-navy-1 hover:text-gold-dark transition-colors"
        aria-label="Cart"
      >
        <IconBag :size="24" />
        <NavCountBadge :count="cartCount" tone="coral" />
      </RouterLink>
      <RouterLink
        to="/client/notifications"
        class="relative w-9 h-9 grid place-items-center text-navy-1 hover:text-gold-dark transition-colors"
        aria-label="Notifications"
      >
        <IconBell :size="24" />
        <NavCountBadge :count="unread" tone="coral" />
      </RouterLink>
    </div>
  </header>
</template>
