<script setup lang="ts">
import AppSkeleton from '@/components/ui/AppSkeleton.vue';
</script>

<template>
  <article class="bg-white border border-line rounded-[18px] p-4 mx-5 my-2 shadow-card">
    <header class="flex items-center gap-3 mb-3">
      <AppSkeleton w="w-11" h="h-11" rounded="lg" />
      <div class="flex-1">
        <AppSkeleton w="w-1/3" h="h-3" />
        <AppSkeleton w="w-1/2" h="h-2.5" rounded="sm" class="mt-1.5" />
      </div>
      <AppSkeleton w="w-12" h="h-4" />
    </header>
    <div class="flex gap-1.5 mb-3">
      <AppSkeleton v-for="i in 7" :key="i" w="w-full" h="h-2.5" rounded="full" />
    </div>
    <div class="flex items-center justify-between pt-2.5 border-t border-line">
      <AppSkeleton w="w-20" h="h-5" />
      <AppSkeleton w="w-14" h="h-3" />
    </div>
  </article>
</template>
