<script setup lang="ts">
import { RouterLink } from 'vue-router';
import AppLogo from '@/components/ui/AppLogo.vue';
import IconBell from '@/components/icons/IconBell.vue';
</script>

<template>
  <header
    class="px-5 pb-2.5 flex items-center justify-between bg-white"
    style="padding-top: max(0.75rem, env(safe-area-inset-top))"
  >
    <AppLogo tone="dark" :height="32" />
    <RouterLink
      to="/client/notifications"
      class="relative w-9 h-9 grid place-items-center text-navy-1 hover:text-gold-dark transition-colors"
      aria-label="Notifications"
    >
      <IconBell :size="18" />
      <span class="absolute top-1 right-1 w-2 h-2 rounded-full bg-coral border-2 border-white" />
    </RouterLink>
  </header>
</template>
