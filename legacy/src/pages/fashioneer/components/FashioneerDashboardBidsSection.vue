<template>
  <BaseCard title="Recent bids" ui-key="card:dashboard-bids">
    <div v-if="bids.length" class="row q-col-gutter-sm">
      <div v-for="bid in bids" :key="bid.id" class="col-12">
        <BidCard :bid="bid" :show-action="false" />
      </div>
    </div>
    <div v-else class="text-caption text-grey-7">No bids yet.</div>
  </BaseCard>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import BaseCard from 'components/base/BaseCard.vue';
import BidCard from 'components/domain/BidCard.vue';
import { bidsApi } from 'src/services/api/bidsApi';
import { passThroughMiddleware, useRequest } from 'src/services/alova';

const { data: bidsResponse } = useRequest(bidsApi.fetchBids({ limit: 4 }), {
  middleware: passThroughMiddleware,
  initialData: [],
});
const bids = computed(() => bidsResponse.value.slice(0, 4));
</script>
