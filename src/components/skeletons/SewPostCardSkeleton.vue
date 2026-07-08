<script setup lang="ts">
// Skeleton for SewPostCard. Pass variant="flat" to match the edge-to-edge
// twitter-style row (Client home + Client posts list); default "boxed" matches
// the original card-with-shadow look still used by Tailor-side lists.
import AppSkeleton from '@/components/ui/AppSkeleton.vue';

interface Props {
  variant?: 'boxed' | 'flat' | 'quote';
}
withDefaults(defineProps<Props>(), { variant: 'boxed' });
</script>

<template>
  <article v-if="variant === 'flat'" class="bg-white px-5 py-3.5 border-b border-cui-line/50">
    <header class="flex items-center gap-2.5 mb-2.5">
      <AppSkeleton w="w-8" h="h-8" rounded="full" />
      <div class="flex-1">
        <AppSkeleton w="w-1/3" h="h-3" />
        <AppSkeleton w="w-1/4" h="h-2.5" class="mt-1" />
      </div>
      <AppSkeleton w="w-16" h="h-5" rounded="md" />
    </header>
    <AppSkeleton w="w-full" h="h-3" class="mb-1.5" />
    <AppSkeleton w="w-5/6" h="h-3" class="mb-2.5" />
    <div class="grid grid-cols-3 gap-1.5">
      <AppSkeleton w="w-full" h="h-20" rounded="md" />
      <AppSkeleton w="w-full" h="h-20" rounded="md" />
      <AppSkeleton w="w-full" h="h-20" rounded="md" />
    </div>
  </article>

  <article
    v-else-if="variant === 'quote'"
    class="bg-white border border-cui-line rounded-[20px] p-4"
  >
    <div class="flex gap-3">
      <AppSkeleton w="w-11" h="h-11" rounded="full" />
      <div class="flex-1 min-w-0">
        <!-- Name + meta -->
        <AppSkeleton w="w-2/5" h="h-3" />
        <AppSkeleton w="w-1/3" h="h-2.5" class="mt-1" />
        <!-- Body block held to the same min-h as the real card so the
             loader occupies exactly 3 lines of space — no layout shift on
             swap. -->
        <div class="mt-2.5 min-h-[4.875em]">
          <AppSkeleton w="w-full" h="h-3" />
          <AppSkeleton w="w-11/12" h="h-3" class="mt-1.5" />
          <AppSkeleton w="w-2/3" h="h-3" class="mt-1.5" />
        </div>
        <!-- Visuals row -->
        <div class="grid grid-cols-3 gap-1.5 mt-3">
          <AppSkeleton w="w-full" h="aspect-square" rounded="md" />
          <AppSkeleton w="w-full" h="aspect-square" rounded="md" />
          <AppSkeleton w="w-full" h="aspect-square" rounded="md" />
        </div>
      </div>
    </div>
  </article>

  <article v-else class="bg-white border border-cui-line rounded-card p-4 shadow-card">
    <header class="flex items-center gap-2.5 mb-2.5">
      <AppSkeleton w="w-9" h="h-9" rounded="md" />
      <div class="flex-1">
        <AppSkeleton w="w-1/3" h="h-3" />
        <AppSkeleton w="w-1/4" h="h-2.5" class="mt-1" />
      </div>
      <AppSkeleton w="w-16" h="h-5" rounded="md" />
    </header>
    <AppSkeleton w="w-full" h="h-3" class="mb-1.5" />
    <AppSkeleton w="w-5/6" h="h-3" class="mb-1.5" />
    <AppSkeleton w="w-2/3" h="h-3" />
    <div class="flex gap-1.5 mt-3">
      <AppSkeleton w="w-14" h="h-5" rounded="md" />
      <AppSkeleton w="w-16" h="h-5" rounded="md" />
      <AppSkeleton w="w-12" h="h-5" rounded="md" />
    </div>
  </article>
</template>
