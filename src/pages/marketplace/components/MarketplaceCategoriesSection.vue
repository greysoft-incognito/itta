<template>
  <section class="itta-section">
    <BaseTabs v-model="category" :tabs="tabs" />
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import BaseTabs from 'components/base/BaseTabs.vue';

const route = useRoute();
const router = useRouter();
const tabs = [
  { name: 'all', label: 'All' },
  { name: 'men', label: 'Men' },
  { name: 'women', label: 'Women' },
  { name: 'kids', label: 'Kids' },
  { name: 'casual', label: 'Casual' },
  { name: 'traditional', label: 'Traditional' },
  { name: 'formal', label: 'Formal' },
];

const category = computed({
  get: () => String(route.query.category ?? 'all'),
  set: (value) => {
    void router.replace({
      query: {
        ...route.query,
        category: value === 'all' ? undefined : value,
      },
    });
  },
});
</script>
