<template>
  <section class="itta-section itta-section--tight">
    <div class="text-subtitle1 text-weight-medium">Featured designs</div>
    <div class="marketplace-masonry q-mt-sm itta-product-grid">
      <div v-for="design in featured" :key="design.id" class="marketplace-item">
        <DesignCard :design="design" @action="goToDetail" />
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import DesignCard from 'components/domain/DesignCard.vue';
import { useDesignsStore } from 'src/stores/designs-store';

const router = useRouter();
const designsStore = useDesignsStore();
const featured = computed(() => designsStore.featured);

function goToDetail(id: string) {
  void router.push(`/marketplace/${id}`);
}
</script>
