<template>
  <BaseCard ui-key="card:dashboard-overview">
    <div class="row q-col-gutter-sm">
      <div class="col-6">
        <div class="itta-dashboard-kpi">
          <div class="text-caption text-grey-7">Active Requests</div>
          <div class="text-subtitle1 text-weight-medium">{{ activeRequestsCount }}</div>
        </div>
      </div>
      <div class="col-6">
        <div class="itta-dashboard-kpi">
          <div class="text-caption text-grey-7">Active Jobs</div>
          <div class="text-subtitle1 text-weight-medium">{{ activeJobsCount }}</div>
        </div>
      </div>
      <div class="col-6">
        <div class="itta-dashboard-kpi">
          <div class="text-caption text-grey-7">Avg Job Progress</div>
          <div class="text-subtitle1 text-weight-medium">{{ averageJobProgress }}%</div>
        </div>
      </div>
      <div class="col-6">
        <div class="itta-dashboard-kpi">
          <div class="text-caption text-grey-7">New Bids</div>
          <div class="text-subtitle1 text-weight-medium">{{ unreadBidsCount }}</div>
        </div>
      </div>
    </div>

    <div class="q-mt-sm">
      <div class="row items-center justify-between">
        <div class="text-caption text-grey-7">Fulfillment pulse</div>
        <div class="text-caption text-weight-medium">{{ averageJobProgress }}%</div>
      </div>
      <q-linear-progress
        class="q-mt-xs"
        rounded
        size="8px"
        color="primary"
        :value="averageJobProgress / 100"
      />
    </div>
  </BaseCard>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import BaseCard from 'components/base/BaseCard.vue';
import { bidsApi } from 'src/services/api/bidsApi';
import { jobsApi } from 'src/services/api/jobsApi';
import { requestsApi } from 'src/services/api/requestsApi';
import { authRequiredMiddleware, passThroughMiddleware, useRequest } from 'src/services/alova';
import type { Bid, Job, SewRequest } from 'src/types/domain';

const { data: requestsResponse } = useRequest(requestsApi.fetchRequests(), {
  middleware: authRequiredMiddleware,
  initialData: [],
});
const { data: jobsResponse } = useRequest(jobsApi.fetchJobs(), {
  middleware: passThroughMiddleware,
  initialData: [],
});
const { data: bidsResponse } = useRequest(bidsApi.fetchBids(), {
  middleware: passThroughMiddleware,
  initialData: [],
});

const activeRequestsCount = computed(
  () => (requestsResponse.value as SewRequest[]).filter((request) => request.status !== 'closed').length
);
const activeJobs = computed(() => (jobsResponse.value as Job[]).filter((job) => job.status !== 'completed'));
const activeJobsCount = computed(() => activeJobs.value.length);
const averageJobProgress = computed(() => {
  if (!activeJobs.value.length) return 0;
  const total = activeJobs.value.reduce((sum, job) => sum + (job.progress ?? 0), 0);
  return Math.round(total / activeJobs.value.length);
});
const unreadBidsCount = computed(() => (bidsResponse.value as Bid[]).filter((bid) => !bid.viewedBySewee).length);
</script>
