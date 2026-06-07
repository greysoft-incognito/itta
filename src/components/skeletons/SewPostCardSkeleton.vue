<script setup lang="ts">
// Skeleton for SewPostCard. Pass variant="flat" to match the edge-to-edge
// twitter-style row (Client home + Client posts list); default "boxed" matches
// the original card-with-shadow look still used by Creator-side lists.
import AppSkeleton from '@/components/ui/AppSkeleton.vue';

interface Props {
  variant?: 'boxed' | 'flat';
}
withDefaults(defineProps<Props>(), { variant: 'boxed' });
</script>

<template>
  <article
    v-if="variant === 'flat'"
    class="bg-white px-5 py-3.5 border-b border-line/50"
  >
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

  <article v-else class="bg-white border border-line rounded-card p-4 shadow-card">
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
