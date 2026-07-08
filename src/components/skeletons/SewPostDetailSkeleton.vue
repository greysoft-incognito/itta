<script setup lang="ts">
// Skeleton for the sew-post detail page. Matches the post-load layout
// (header → poster strip → 4:5 carousel → body + meta → bids → rails)
// so the page doesn't reflow when the request resolves. The shared
// DetailPageSkeleton is wrong here — it assumes a square hero + body
// pattern that doesn't reflect this surface anymore.
import AppSkeleton from '@/components/ui/AppSkeleton.vue';
</script>

<template>
  <main class="bg-white">
    <!-- Header: naked back arrow + title + ellipsis spacer. -->
    <header
      class="px-5 pb-3 flex items-center justify-between"
      style="padding-top: max(0.75rem, env(safe-area-inset-top))"
    >
      <AppSkeleton w="w-6" h="h-6" />
      <AppSkeleton w="w-24" h="h-4" />
      <AppSkeleton w="w-6" h="h-6" />
    </header>

    <!-- Poster strip: avatar + name + meta + Follow placeholder. -->
    <section class="px-5 py-3 border-b border-cui-line/40 flex items-center gap-3">
      <AppSkeleton w="w-9" h="h-9" rounded="lg" />
      <div class="flex-1 min-w-0">
        <AppSkeleton w="w-1/2" h="h-3.5" />
        <AppSkeleton w="w-1/3" h="h-2.5" class="mt-1.5" />
      </div>
      <AppSkeleton w="w-16" h="h-7" rounded="lg" />
    </section>

    <!-- Carousel: 4:5 frame. -->
    <section class="bg-cui-panel">
      <div class="aspect-[4/5]">
        <AppSkeleton w="w-full" h="h-full" />
      </div>
    </section>

    <!-- Body + tags + 2-col meta. -->
    <section class="px-5 py-4 border-b border-cui-line grid gap-2.5">
      <AppSkeleton w="w-full" h="h-3.5" />
      <AppSkeleton w="w-11/12" h="h-3.5" />
      <AppSkeleton w="w-3/4" h="h-3.5" />
      <div class="flex flex-wrap gap-1.5 mt-2">
        <AppSkeleton w="w-14" h="h-5" rounded="md" />
        <AppSkeleton w="w-20" h="h-5" rounded="md" />
        <AppSkeleton w="w-16" h="h-5" rounded="md" />
      </div>
      <div class="grid grid-cols-2 gap-3 mt-3">
        <div class="grid gap-1.5">
          <AppSkeleton w="w-12" h="h-2.5" />
          <AppSkeleton w="w-20" h="h-4" />
        </div>
        <div class="grid gap-1.5">
          <AppSkeleton w="w-14" h="h-2.5" />
          <AppSkeleton w="w-16" h="h-4" />
        </div>
        <div class="grid gap-1.5">
          <AppSkeleton w="w-14" h="h-2.5" />
          <AppSkeleton w="w-24" h="h-4" />
        </div>
        <div class="grid gap-1.5">
          <AppSkeleton w="w-10" h="h-2.5" />
          <AppSkeleton w="w-8" h="h-4" />
        </div>
      </div>
    </section>

    <!-- Bids section header + 2 row placeholders. -->
    <section class="px-5 py-4 grid gap-2.5">
      <AppSkeleton w="w-32" h="h-4" class="mb-1" />
      <div v-for="i in 2" :key="`b-${i}`" class="rounded-card border border-cui-line p-4 grid gap-2">
        <div class="flex items-center gap-3">
          <AppSkeleton w="w-9" h="h-9" rounded="full" />
          <div class="flex-1 min-w-0">
            <AppSkeleton w="w-1/2" h="h-3.5" />
            <AppSkeleton w="w-1/3" h="h-2.5" class="mt-1" />
          </div>
          <AppSkeleton w="w-16" h="h-4" />
        </div>
        <AppSkeleton w="w-full" h="h-3" class="mt-1" />
      </div>
    </section>

    <!-- Related requests rail placeholder. -->
    <section class="pt-4 pb-2 border-t border-cui-line/40">
      <div class="flex items-center justify-between px-5 mb-3">
        <AppSkeleton w="w-28" h="h-4" />
        <AppSkeleton w="w-14" h="h-3" />
      </div>
      <div class="flex gap-3 px-5 overflow-hidden">
        <article
          v-for="i in 4"
          :key="`r-${i}`"
          class="w-[150px] flex-shrink-0 rounded-card border border-cui-line overflow-hidden"
        >
          <AppSkeleton w="w-full" h="aspect-square" />
          <div class="px-3 py-2.5 grid gap-1.5">
            <AppSkeleton w="w-14" h="h-2.5" />
            <AppSkeleton w="w-11/12" h="h-3" />
            <AppSkeleton w="w-1/2" h="h-2.5" />
          </div>
        </article>
      </div>
    </section>

    <!-- More to love designs rail placeholder. -->
    <section class="pt-4 pb-6">
      <div class="flex items-center justify-between px-5 mb-3">
        <AppSkeleton w="w-24" h="h-4" />
        <AppSkeleton w="w-14" h="h-3" />
      </div>
      <div class="flex gap-3 px-5 overflow-hidden">
        <article
          v-for="i in 4"
          :key="`d-${i}`"
          class="w-[140px] flex-shrink-0"
        >
          <AppSkeleton w="w-full" h="aspect-[3/4]" rounded="lg" />
          <AppSkeleton w="w-3/4" h="h-3" class="mt-2" />
          <AppSkeleton w="w-1/2" h="h-2.5" class="mt-1" />
        </article>
      </div>
    </section>
  </main>
</template>
