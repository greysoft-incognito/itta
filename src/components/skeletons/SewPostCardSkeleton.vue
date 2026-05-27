<script setup lang="ts">
import AppSkeleton from '@/components/ui/AppSkeleton.vue';
</script>

<template>
  <article class="bg-white border border-line rounded-card p-4 shadow-card">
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
