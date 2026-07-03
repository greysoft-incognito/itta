<script setup lang="ts">
import AppSkeleton from '@/components/ui/AppSkeleton.vue';
</script>

<template>
  <article class="bg-white border border-cui-line rounded-[18px] p-3.5">
    <header class="flex items-center gap-3 mb-2.5">
      <AppSkeleton w="w-14" h="h-14" rounded="lg" />
      <div class="flex-1">
        <AppSkeleton w="w-2/3" h="h-3.5" />
        <AppSkeleton w="w-1/2" h="h-2.5" class="mt-1.5" />
      </div>
      <AppSkeleton w="w-14" h="h-4" rounded="md" />
    </header>
    <div class="flex gap-1.5">
      <AppSkeleton w="w-full" h="h-[60px]" rounded="md" />
      <AppSkeleton w="w-full" h="h-[60px]" rounded="md" />
      <AppSkeleton w="w-full" h="h-[60px]" rounded="md" />
    </div>
  </article>
</template>
