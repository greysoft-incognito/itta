<template>
  <section class="itta-section">
    <div class="text-subtitle1 text-weight-medium">Active jobs</div>
    <div class="row q-col-gutter-md q-mt-sm">
      <div v-for="job in jobs" :key="job.id" class="col-12 col-sm-6">
        <JobCard :job="job" @action="goToJob" />
      </div>
    </div>
    <div v-if="isLoading" class="text-caption text-grey-7 q-mt-md">
      Loading jobs...
    </div>
    <div v-else-if="error" class="text-caption text-negative q-mt-md">
      {{ error }}
    </div>
    <div v-else-if="!jobs.length" class="text-caption text-grey-7 q-mt-md">
      No active jobs.
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import JobCard from 'components/domain/JobCard.vue';
import { jobsApi } from 'src/services/api/jobsApi';
import { passThroughMiddleware, useRequest } from 'src/services/alova';

const router = useRouter();
const route = useRoute();
const { data: jobsResponse, loading: isLoading, error } = useRequest(jobsApi.fetchJobs(), {
  middleware: passThroughMiddleware,
  initialData: [],
});
const jobs = computed(() => jobsResponse.value);

function goToJob(id: string) {
  const basePath = route.path.startsWith('/fashioneer/profile/')
    ? '/fashioneer/profile/jobs'
    : '/fashioneer/jobs';
  void router.push(`${basePath}/${id}`);
}
</script>
