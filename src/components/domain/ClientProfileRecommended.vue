<script setup lang="ts">
import { useRouter } from 'vue-router';
import DesignCard from '@/components/domain/DesignCard.vue';
import DesignCardSkeleton from '@/components/skeletons/DesignCardSkeleton.vue';
import type { Design } from '@/types/domain';

const router = useRouter();
function openDesign(id: string) {
  void router.push(`/designs/${id}`);
}

interface Props {
  designs: (Design & { bookmarked?: boolean })[];
  loading?: boolean;
}
defineProps<Props>();
</script>

<template>
  <!-- AliExpress's "More to love" pattern as a feed tail. 2-col design grid,
       8 picks. Skeletons hold the slot during the first fetch so the grid
       doesn't appear and vanish. -->
  <section class="px-5 pt-5 pb-6 bg-white mt-2">
    <h2 class="text-sm font-bold text-cui-ink mb-3">Recommended for you</h2>
    <div v-if="loading" class="grid grid-cols-2 gap-3">
      <DesignCardSkeleton
        v-for="i in 4"
        :key="`rec-skel-${i}`"
        class="!w-full !h-auto aspect-[4/5]"
      />
    </div>
    <div v-else-if="designs.length" class="grid grid-cols-2 gap-3">
      <DesignCard
        v-for="d in designs.slice(0, 8)"
        :key="d.id"
        :design="d"
        :show-heart="false"
        class="!w-full !h-auto aspect-[4/5]"
        @click="openDesign(d.id)"
      />
    </div>
    <div v-else class="text-center text-xs text-cui-mute py-6">
      Nothing to recommend just yet. Browse the marketplace to see picks here.
    </div>
  </section>
</template>
