<script setup lang="ts">
import { RouterLink } from 'vue-router';
import SewPostCard from '@/components/domain/SewPostCard.vue';
import SewPostCardSkeleton from '@/components/skeletons/SewPostCardSkeleton.vue';
import type { SewPost } from '@/types/domain';

interface Props {
  posts: SewPost[];
  loading?: boolean;
}
defineProps<Props>();
defineEmits<{
  (e: 'select', id: string): void;
}>();
</script>

<template>
  <!-- Horizontal scroll of quote-style cards. Each tile is 85% of the
       viewport so one fits with a peek of the next — signals "swipe for
       more" without the chrome of a carousel.
       Hide the whole section (title + see-all link) when there's nothing
       to show and we're not still loading. -->
  <section v-if="loading || posts.length" class="page-section pb-4">
    <div class="itta-section">
      <h2 class="itta-section-title">See what people are asking for</h2>
      <RouterLink to="/client/posts" class="itta-section-link">View all ›</RouterLink>
    </div>
    <div class="flex gap-3 px-5 overflow-x-auto no-scrollbar">
      <template v-if="loading && !posts.length">
        <div v-for="i in 3" :key="`ss-${i}`" class="w-[85%] shrink-0">
          <SewPostCardSkeleton variant="quote" />
        </div>
      </template>
      <div
        v-else
        v-for="p in posts"
        :key="p.id"
        class="w-[85%] shrink-0"
        @click="$emit('select', p.id)"
      >
        <SewPostCard :post="p" variant="quote" />
      </div>
    </div>
  </section>
</template>
