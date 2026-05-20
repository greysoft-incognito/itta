<template>
  <section class="itta-section">
    <div class="text-subtitle1 text-weight-medium">Sew requests inbox</div>
    <div class="row q-col-gutter-md q-mt-sm">
      <div v-for="request in requests" :key="request.id" class="col-12 col-sm-6">
        <RequestCard :request="request" button-label="Open" @action="openRequest" />
      </div>
    </div>
    <div v-if="isLoading" class="text-caption text-grey-7 q-mt-md">
      Loading requests...
    </div>
    <div v-else-if="error" class="text-caption text-negative q-mt-md">
      {{ error }}
    </div>
    <div v-else-if="!requests.length" class="text-caption text-grey-7 q-mt-md">
      No open requests right now.
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import RequestCard from 'components/domain/RequestCard.vue';
import { requestsApi } from 'src/services/api/requestsApi';
import { authRequiredMiddleware, useRequest } from 'src/services/alova';
import type { SewRequest } from 'src/types/domain';

const { data: requestsResponse, loading: isLoading, error } = useRequest(requestsApi.fetchRequests({ status: 'open' }), {
  middleware: authRequiredMiddleware,
  initialData: [],
});
const requests = computed(() => (requestsResponse.value as SewRequest[]).filter((item) => item.status === 'open'));
const router = useRouter();
const route = useRoute();

function openRequest(id: string) {
  const basePath = route.path.startsWith('/fashioneer/profile/')
    ? '/fashioneer/profile/requests'
    : '/fashioneer/requests';
  void router.push(`${basePath}/${id}`);
}
</script>
