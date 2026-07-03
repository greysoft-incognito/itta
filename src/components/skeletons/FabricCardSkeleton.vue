<script setup lang="ts">
import AppSkeleton from '@/components/ui/AppSkeleton.vue';
</script>

<template>
  <article class="bg-white border border-cui-line rounded-[18px] overflow-hidden">
    <AppSkeleton w="w-full" h="h-[140px]" rounded="sm" />
    <div class="px-3 py-2.5">
      <AppSkeleton w="w-3/4" h="h-3" />
      <AppSkeleton w="w-1/2" h="h-2.5" class="mt-1.5" />
      <AppSkeleton w="w-1/3" h="h-3.5" class="mt-2" />
    </div>
  </article>
</template>
