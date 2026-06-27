<script setup lang="ts">
import { RouterLink } from 'vue-router';
import FabricMiniCard from '@/components/domain/FabricMiniCard.vue';
import AppSkeleton from '@/components/ui/AppSkeleton.vue';
import type { Fabric } from '@/types/domain';

interface Props {
  fabrics: Fabric[];
  loading?: boolean;
}
defineProps<Props>();
defineEmits<{
  (e: 'select', listingId: string | undefined): void;
}>();
</script>

<template>
  <!-- An orphaned section heading reads as broken — hide the whole rail
       when there's nothing to show and we're not still loading. -->
  <section v-if="loading || fabrics.length" class="page-section pb-3">
    <div class="itta-section">
      <h2 class="itta-section-title">Fresh fabrics</h2>
      <RouterLink to="/c/fresh-fabrics" class="itta-section-link">Shop all ›</RouterLink>
    </div>
    <div class="flex gap-1.5 px-5 overflow-x-auto no-scrollbar">
      <template v-if="loading && !fabrics.length">
        <article v-for="i in 5" :key="`fs-${i}`" class="w-[110px] flex-shrink-0">
          <AppSkeleton w="w-[110px]" h="h-[110px]" rounded="lg" />
          <AppSkeleton w="w-3/4" h="h-3" class="mt-2" />
          <AppSkeleton w="w-1/2" h="h-2.5" class="mt-1" />
        </article>
      </template>
      <FabricMiniCard
        v-else
        v-for="f in fabrics"
        :key="f.id"
        :fabric="f"
        @click="$emit('select', f.listingId)"
      />
    </div>
  </section>
</template>
