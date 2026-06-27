<script setup lang="ts">
import { RouterLink } from 'vue-router';
import DesignCard from '@/components/domain/DesignCard.vue';
import DesignCardSkeleton from '@/components/skeletons/DesignCardSkeleton.vue';
import type { Design } from '@/types/domain';

// A horizontally-scrolling rail of DesignCards. Reused for Trending and
// Picked-for-you; title/link/key-prefix are all parameterised.
interface Props {
  title: string;
  link: string;
  linkLabel?: string;
  designs: (Design & { bookmarked?: boolean })[];
  loading?: boolean;
  /** Prefix for v-for :key so multiple rails with overlapping ids don't collide. */
  keyPrefix?: string;
}
withDefaults(defineProps<Props>(), {
  linkLabel: 'See all ›',
  keyPrefix: 'd',
});
defineEmits<{
  (e: 'select', d: Design): void;
}>();
</script>

<template>
  <!-- An orphaned section heading reads as broken — hide the whole rail
       when there's nothing to show and we're not still loading. -->
  <section v-if="loading || designs.length" class="page-section pb-3">
    <div class="itta-section">
      <h2 class="itta-section-title">{{ title }}</h2>
      <RouterLink :to="link" class="itta-section-link">{{ linkLabel }}</RouterLink>
    </div>
    <div class="flex gap-3 px-5 overflow-x-auto no-scrollbar">
      <template v-if="loading && !designs.length">
        <DesignCardSkeleton v-for="i in 4" :key="`${keyPrefix}-sk-${i}`" />
      </template>
      <DesignCard
        v-else
        v-for="d in designs"
        :key="`${keyPrefix}-${d.id}`"
        :design="d"
        :show-heart="false"
        class="cursor-pointer"
        @click="$emit('select', d)"
      />
    </div>
  </section>
</template>
