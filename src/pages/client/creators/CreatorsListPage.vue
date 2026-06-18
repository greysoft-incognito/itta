<script setup lang="ts">
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { useRequest } from '@/services/alova';
import BackButton from '@/components/layout/BackButton.vue';
import CreatorCard from '@/components/domain/CreatorCard.vue';
import { creatorsApi } from '@/services/api/creators';
import { filterDiscoverable, rankCreators } from '@/utils/discovery';

const router = useRouter();

const { data: res, loading } = useRequest(() => creatorsApi.list({ perPage: 50 }), {
  immediate: true,
});
const creators = computed(() => rankCreators(filterDiscoverable(res.value?.data ?? [])));

function open(id: string) {
  void router.push(`/creators/${id}`);
}
</script>

<template>
  <section
    class="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-line px-5 pt-3.5 pb-3 flex items-center justify-between"
  >
    <BackButton fallback="/" />
    <h1 class="text-base font-bold text-ink-1">Creators</h1>
    <span class="w-9 h-9" />
  </section>

  <main v-if="loading" class="min-h-[40vh] grid place-items-center text-ink-3 text-sm">Loading…</main>

  <section v-else class="px-5 py-4">
    <div v-if="!creators.length" class="text-center text-ink-3 text-sm py-12">
      No creators to show yet.
    </div>
    <div v-else class="grid grid-cols-2 gap-3 stagger">
      <CreatorCard v-for="c in creators" :key="c.id" :creator="c" @click="open(c.id)" />
    </div>
  </section>
</template>
