<script setup lang="ts">
import { RouterLink } from 'vue-router';
import CreatorCard from '@/components/domain/CreatorCard.vue';
import CreatorCardSkeleton from '@/components/skeletons/CreatorCardSkeleton.vue';
import type { Creator } from '@/types/domain';

interface Props {
  creators: Creator[];
  loading?: boolean;
}
defineProps<Props>();
defineEmits<{
  (e: 'select', id: string): void;
}>();
</script>

<template>
  <section class="page-section pb-3">
    <div class="itta-section">
      <h2 class="itta-section-title">Top creators near you</h2>
      <RouterLink to="/creators" class="itta-section-link">See all ›</RouterLink>
    </div>
    <div class="flex gap-3 px-5 overflow-x-auto no-scrollbar stagger">
      <template v-if="loading && !creators.length">
        <CreatorCardSkeleton v-for="i in 4" :key="`cs-${i}`" />
      </template>
      <CreatorCard
        v-else
        v-for="f in creators"
        :key="f.id"
        :creator="f"
        @click="$emit('select', f.id)"
      />
    </div>
  </section>
</template>
