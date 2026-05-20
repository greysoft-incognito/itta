<template>
  <section class="itta-section">
    <BaseInput v-model="search" label="Search designs">
      <template #append>
        <q-btn
          round
          dense
          flat
          icon="search"
          aria-label="Search"
          @click="submitSearch"
        />
      </template>
    </BaseInput>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import BaseInput from 'components/base/BaseInput.vue';

const route = useRoute();
const router = useRouter();
const search = computed({
  get: () => String(route.query.search ?? ''),
  set: (value) => {
    void router.replace({ query: { ...route.query, search: value } });
  },
});

function submitSearch() {
  const query = search.value.trim();
  void router.replace({
    query: {
      ...route.query,
      search: query || undefined,
      searchActive: query.length ? '1' : undefined,
    },
  });
}
</script>
