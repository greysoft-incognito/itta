<template>
  <BaseCard title="Portfolio preview" ui-key="card:profile-portfolio">
    <div v-if="items.length" class="row q-col-gutter-sm">
      <div v-for="item in items" :key="item.id" class="col-6">
        <q-img :src="item.imageUrl" ratio="1" class="itta-thumb" />
        <div class="text-caption text-weight-medium q-mt-xs">{{ item.title }}</div>
      </div>
    </div>
    <div v-else class="text-caption text-grey-7">No portfolio items yet.</div>
  </BaseCard>
</template>

<script setup lang="ts">
import BaseCard from 'components/base/BaseCard.vue';
import { designsApi } from 'src/services/api/designsApi';
import { passThroughMiddleware, useRequest } from 'src/services/alova';
import type { FashioneerProfile } from 'src/types/domain';

const { profile } = defineProps<{
  profile: FashioneerProfile;
}>();

const { data: items } = useRequest(
  designsApi.fetchDesigns({ limit: 4, fashioneerId: profile.id }),
  {
    middleware: passThroughMiddleware,
    initialData: [],
  },
);
</script>
