<script setup lang="ts">
// Skeleton for the design detail page. Matches the post-load layout
// (transparent header → square carousel → title/meta/price →
// variants → tailor card → about → reviews → related rail → bottom
// action bar) so the page doesn't reflow when the request resolves.
import AppSkeleton from '@/components/ui/AppSkeleton.vue';
</script>

<template>
  <main class="bg-white">
    <!-- Sticky header placeholder: back arrow + search + share. The
         real header floats transparent over the carousel; the skeleton
         keeps the same shape so the layout doesn't shift. -->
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

    <!-- Hero carousel: square. -->
    <section class="bg-cui-panel">
      <div class="aspect-square">
        <AppSkeleton w="w-full" h="h-full" />
      </div>
    </section>

    <!-- Title + meta + price. -->
    <section class="px-5 pt-5 pb-4 grid gap-2.5">
      <AppSkeleton w="w-4/5" h="h-4" />
      <AppSkeleton w="w-2/5" h="h-2.5" class="mt-1" />
      <div class="flex items-baseline gap-2 mt-3">
        <AppSkeleton w="w-24" h="h-6" />
        <AppSkeleton w="w-16" h="h-2.5" />
      </div>
    </section>

    <!-- Variants picker. -->
    <section class="px-5 py-3 border-t border-cui-line grid gap-2">
      <AppSkeleton w="w-12" h="h-3" />
      <div class="flex gap-2">
        <AppSkeleton v-for="i in 4" :key="`v-${i}`" w="w-10" h="h-10" rounded="full" />
      </div>
    </section>

    <!-- Tailor card. -->
    <section class="px-5 py-4 border-t border-cui-line flex items-center gap-3">
      <AppSkeleton w="w-11" h="h-11" rounded="lg" />
      <div class="flex-1 min-w-0">
        <AppSkeleton w="w-1/2" h="h-3.5" />
        <AppSkeleton w="w-2/3" h="h-2.5" class="mt-1" />
      </div>
      <AppSkeleton w="w-3" h="h-3" />
    </section>

    <!-- About paragraph. -->
    <section class="px-5 py-5 border-t border-cui-line grid gap-2">
      <AppSkeleton w="w-32" h="h-3" />
      <AppSkeleton w="w-full" h="h-3" class="mt-2" />
      <AppSkeleton w="w-11/12" h="h-3" />
      <AppSkeleton w="w-4/5" h="h-3" />
    </section>

    <!-- Reviews placeholder. Single-row summary; full list lands when
         the section component mounts with real data. -->
    <section class="px-5 py-5 border-t border-cui-line grid gap-2.5">
      <AppSkeleton w="w-28" h="h-3" />
      <div class="flex items-center gap-2 mt-2">
        <AppSkeleton w="w-12" h="h-6" />
        <AppSkeleton w="w-20" h="h-3" />
      </div>
    </section>

    <!-- Related designs rail. -->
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
