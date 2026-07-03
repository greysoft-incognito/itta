<script setup lang="ts">
// Skeleton for the marketplace product detail page. Matches the live
// layout (transparent header → square carousel → title/meta/price →
// variants → size → quantity/total → about → reviews → related rail
// → bottom action bar) so the page doesn't reflow on resolve.
import AppSkeleton from '@/components/ui/AppSkeleton.vue';
</script>

<template>
  <main class="bg-white">
    <!-- Sticky header placeholder: back arrow + search + share. -->
    <header
      class="absolute inset-x-0 top-0 z-30 px-5 pb-2 flex items-center justify-between gap-2"
      style="padding-top: max(0.75rem, env(safe-area-inset-top))"
    >
      <AppSkeleton w="w-6" h="h-6" />
      <div class="flex items-center gap-2">
        <AppSkeleton w="w-9" h="h-9" rounded="full" />
        <AppSkeleton w="w-9" h="h-9" rounded="full" />
      </div>
    </header>

    <!-- Carousel: square. -->
    <section class="bg-cui-panel">
      <div class="aspect-square">
        <AppSkeleton w="w-full" h="h-full" />
      </div>
    </section>

    <!-- Title + meta + price + seller. -->
    <section class="px-5 pt-5 pb-4 grid gap-2.5">
      <AppSkeleton w="w-4/5" h="h-4" />
      <AppSkeleton w="w-2/5" h="h-2.5" class="mt-1" />
      <div class="flex items-baseline gap-2 mt-3">
        <AppSkeleton w="w-24" h="h-6" />
        <AppSkeleton w="w-16" h="h-3" />
      </div>
      <div class="flex items-center gap-2 mt-3">
        <AppSkeleton w="w-9" h="h-9" rounded="full" />
        <AppSkeleton w="w-1/2" h="h-3" />
      </div>
    </section>

    <!-- Variants. -->
    <section class="px-5 py-3 border-t border-cui-line grid gap-2">
      <AppSkeleton w="w-12" h="h-3" />
      <div class="flex gap-2">
        <AppSkeleton v-for="i in 4" :key="`v-${i}`" w="w-10" h="h-10" rounded="full" />
      </div>
    </section>

    <!-- Size picker. -->
    <section class="px-5 py-4 border-t border-cui-line grid gap-2">
      <AppSkeleton w="w-12" h="h-3" />
      <div class="flex gap-2 flex-wrap">
        <AppSkeleton v-for="i in 5" :key="`s-${i}`" w="w-12" h="h-9" rounded="lg" />
      </div>
    </section>

    <!-- Quantity + total. -->
    <section class="px-5 py-4 border-t border-cui-line">
      <div class="flex items-center justify-between">
        <div class="grid gap-1.5">
          <AppSkeleton w="w-16" h="h-2.5" />
          <AppSkeleton w="w-24" h="h-8" />
        </div>
        <div class="grid gap-1.5 items-end justify-items-end">
          <AppSkeleton w="w-10" h="h-2.5" />
          <AppSkeleton w="w-24" h="h-5" />
        </div>
      </div>
    </section>

    <!-- About paragraph. -->
    <section class="px-5 py-5 border-t border-cui-line grid gap-2">
      <AppSkeleton w="w-32" h="h-3" />
      <AppSkeleton w="w-full" h="h-3" class="mt-2" />
      <AppSkeleton w="w-11/12" h="h-3" />
      <AppSkeleton w="w-4/5" h="h-3" />
    </section>

    <!-- Reviews summary. -->
    <section class="px-5 py-5 border-t border-cui-line grid gap-2.5">
      <AppSkeleton w="w-28" h="h-3" />
      <div class="flex items-center gap-2 mt-2">
        <AppSkeleton w="w-12" h="h-6" />
        <AppSkeleton w="w-20" h="h-3" />
      </div>
    </section>

    <!-- Related products rail. -->
    <section class="pt-4 pb-6 border-t border-cui-line">
      <div class="flex items-center justify-between px-5 mb-3">
        <AppSkeleton w="w-36" h="h-4" />
        <AppSkeleton w="w-14" h="h-3" />
      </div>
      <div class="flex gap-3 px-5 overflow-hidden">
        <article v-for="i in 4" :key="`r-${i}`" class="w-[140px] flex-shrink-0">
          <AppSkeleton w="w-full" h="aspect-[3/4]" rounded="lg" />
          <AppSkeleton w="w-3/4" h="h-3" class="mt-2" />
          <AppSkeleton w="w-1/2" h="h-2.5" class="mt-1" />
        </article>
      </div>
    </section>

    <!-- Bottom action bar spacer. -->
    <div class="h-24" />
  </main>
</template>
