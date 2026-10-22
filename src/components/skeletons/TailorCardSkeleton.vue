<script setup lang="ts">
import AppSkeleton from '@/components/ui/AppSkeleton.vue';
</script>

<template>
  <article
    class="w-[140px] flex-shrink-0 bg-white border border-cui-line rounded-card overflow-hidden"
  >
    <AppSkeleton w="w-full" h="h-[120px]" rounded="sm" />
    <div class="px-3 py-2.5">
      <AppSkeleton w="w-3/4" h="h-3" />
      <AppSkeleton w="w-1/2" h="h-2.5" class="mt-1.5" />
      <div class="flex items-center gap-1.5 mt-2">
        <AppSkeleton w="w-10" h="h-3" />
        <AppSkeleton w="w-8" h="h-3" />
        <AppSkeleton w="w-10" h="h-3" class="ml-auto" />
      </div>
    </div>
  </article>
</template>
