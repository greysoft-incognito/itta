<script setup lang="ts">
// Reusable skeleton for product/post/order/job detail pages while the
// data fetches. Matches the common layout shape so content lands in
// place rather than triggering a layout shift. Replaces the plain
// "Loading…" centred-text fallback per the skeletons-mandatory rule.
import AppSkeleton from '@/components/ui/AppSkeleton.vue';
</script>

<template>
  <main class="bg-white">
    <!-- Sticky header placeholder: back chip · title · action chip. -->
    <header class="px-5 py-3 flex items-center gap-2">
      <AppSkeleton w="w-9" h="h-9" rounded="full" />
      <AppSkeleton w="w-32" h="h-4" class="flex-1 mx-2" />
      <AppSkeleton w="w-9" h="h-9" rounded="full" />
    </header>

    <!-- Hero / cover image area. -->
    <div class="px-5">
      <AppSkeleton w="w-full" h="aspect-square" rounded="lg" />
    </div>

    <!-- Body lines (title, subtitle, paragraph). -->
    <div class="px-5 pt-4 pb-6 grid gap-2.5">
      <AppSkeleton w="w-3/4" h="h-5" />
      <AppSkeleton w="w-1/2" h="h-3.5" />
      <AppSkeleton w="w-full" h="h-3" class="mt-3" />
      <AppSkeleton w="w-11/12" h="h-3" />
      <AppSkeleton w="w-4/5" h="h-3" />
    </div>
  </main>
</template>
