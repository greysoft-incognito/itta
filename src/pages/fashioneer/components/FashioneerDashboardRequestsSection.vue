<template>
  <BaseCard title="Open requests" ui-key="card:dashboard-requests">
    <div v-if="requests.length" class="row q-col-gutter-sm">
      <div v-for="request in requests" :key="request.id" class="col-12">
        <RequestCard :request="request" :show-action="false" />
      </div>
    </div>
    <div v-else class="text-caption text-grey-7">No open requests.</div>
  </BaseCard>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import BaseCard from 'components/base/BaseCard.vue';
import RequestCard from 'components/domain/RequestCard.vue';
import { requestsApi } from 'src/services/api/requestsApi';
import { authRequiredMiddleware, useRequest } from 'src/services/alova';
import type { SewRequest } from 'src/types/domain';

const { data: requestsResponse } = useRequest(requestsApi.fetchRequests({ status: 'open', limit: 3 }), {
  middleware: authRequiredMiddleware,
  initialData: [],
});
const requests = computed(() =>
  (requestsResponse.value as SewRequest[]).filter((item) => item.status === 'open').slice(0, 3)
);
</script>
