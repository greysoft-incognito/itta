<template>
  <BaseCard title="Active jobs" ui-key="card:dashboard-jobs">
    <div class="row no-wrap scroll q-gutter-sm">
      <div v-for="job in jobs" :key="job.id" class="col-8">
        <JobCard :job="job" :show-action="false" />
      </div>
    </div>
    <div v-if="!jobs.length" class="text-caption text-grey-7 q-mt-sm">
      No active jobs.
    </div>
  </BaseCard>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import BaseCard from 'components/base/BaseCard.vue';
import JobCard from 'components/domain/JobCard.vue';
import { jobsApi } from 'src/services/api/jobsApi';
import { passThroughMiddleware, useRequest } from 'src/services/alova';

const { data: jobsResponse } = useRequest(jobsApi.fetchJobs({ limit: 5 }), {
  middleware: passThroughMiddleware,
  initialData: [],
});
const jobs = computed(() => jobsResponse.value.slice(0, 5));
</script>
