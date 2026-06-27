<script setup lang="ts">
import { RouterLink } from 'vue-router';
import TailorCard from '@/components/domain/TailorCard.vue';
import TailorCardSkeleton from '@/components/skeletons/TailorCardSkeleton.vue';
import type { Tailor } from '@/types/domain';

interface Props {
  tailors: Tailor[];
  loading?: boolean;
}
defineProps<Props>();
defineEmits<{
  (e: 'select', id: string): void;
}>();
</script>

<template>
  <!-- Hide the whole section (title included) when there's nothing to show
       and we're not loading — an orphaned section header reads as broken. -->
  <section v-if="loading || tailors.length" class="page-section pb-3">
    <div class="itta-section">
      <h2 class="itta-section-title">Top tailors near you</h2>
      <RouterLink to="/tailors" class="itta-section-link">See all ›</RouterLink>
    </div>
    <div class="flex gap-3 px-5 overflow-x-auto no-scrollbar">
      <template v-if="loading && !tailors.length">
        <TailorCardSkeleton v-for="i in 4" :key="`cs-${i}`" />
      </template>
      <TailorCard
        v-else
        v-for="f in tailors"
        :key="f.id"
        :tailor="f"
        @click="$emit('select', f.id)"
      />
    </div>
  </section>
</template>
