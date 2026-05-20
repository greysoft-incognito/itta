<template>
  <section class="itta-section">
    <div class="text-subtitle1 text-weight-medium">My sew requests</div>
    <div class="row q-col-gutter-md q-mt-sm">
      <div class="col-12 col-sm-6">
        <RequestCard
          v-for="request in requests"
          :key="request.id"
          :request="request"
          button-label="View bids"
          @action="openRequest"
        />
        <div v-if="isLoading" class="text-caption text-grey-7 q-mt-md">
          Loading requests...
        </div>
        <div v-else-if="error" class="text-caption text-negative q-mt-md">
          {{ error }}
        </div>
        <div v-else-if="!requests.length" class="text-caption text-grey-7 q-mt-md">
          No requests yet.
        </div>
      </div>
      <div class="col-12 col-sm-6">
        <BaseCard title="Bid summary" ui-key="card:bid-summary">
          <div v-if="selectedRequest">
            <div class="text-body2">
              Bids received: {{ bidCount }}
            </div>
            <div class="text-caption text-grey-7">
              Open the request to view bid details and accept.
            </div>
          </div>
          <div v-else class="text-caption text-grey-7">
            Select a request to view bid summary.
          </div>
        </BaseCard>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import BaseCard from 'components/base/BaseCard.vue';
import RequestCard from 'components/domain/RequestCard.vue';
import { requestsApi } from 'src/services/api/requestsApi';
import { bidsApi } from 'src/services/api/bidsApi';
import { authRequiredMiddleware, passThroughMiddleware, useRequest } from 'src/services/alova';
import type { SewRequest } from 'src/types/domain';

const selectedRequestId = ref('');
const router = useRouter();
const route = useRoute();
const { data: requestsResponse, loading: isLoading, error } = useRequest(requestsApi.fetchRequests(), {
  middleware: authRequiredMiddleware,
  initialData: [],
});
const { data: bidsResponse, send: fetchBids } = useRequest(
  () => bidsApi.listBids(selectedRequestId.value),
  {
    immediate: false,
    middleware: passThroughMiddleware,
    initialData: [],
  },
);

const requests = computed(() => requestsResponse.value as SewRequest[]);
const selectedRequest = computed(() =>
  requests.value.find((item) => item.id === selectedRequestId.value)
);
const bidCount = computed(() => selectedRequestId.value ? bidsResponse.value.length : 0);

watch(selectedRequestId, (id) => {
  if (id) void fetchBids();
});

function openRequest(id: string) {
  selectedRequestId.value = id;
  const basePath = route.path.startsWith('/customer/profile/')
    ? '/customer/profile/requests'
    : '/customer/requests';
  void router.push(`${basePath}/${id}`);
}
</script>
