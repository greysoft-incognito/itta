<script setup lang="ts">
import AppSkeleton from '@/components/ui/AppSkeleton.vue';
</script>

<template>
  <article class="bg-white px-5 py-3.5 border-b border-cui-line/50">
    <header class="flex items-start gap-3 mb-3">
      <AppSkeleton w="w-11" h="h-11" rounded="lg" />
      <div class="flex-1">
        <AppSkeleton w="w-1/3" h="h-3" />
        <AppSkeleton w="w-1/2" h="h-2.5" rounded="sm" class="mt-1.5" />
      </div>
      <div class="flex flex-col items-end gap-1.5">
        <AppSkeleton w="w-12" h="h-3" />
        <AppSkeleton w="w-16" h="h-3.5" />
        <AppSkeleton w="w-12" h="h-2.5" rounded="sm" />
      </div>
    </header>
    <div class="flex gap-1.5">
      <AppSkeleton v-for="i in 7" :key="i" w="w-full" h="h-2.5" rounded="full" />
    </div>
  </article>
</template>
