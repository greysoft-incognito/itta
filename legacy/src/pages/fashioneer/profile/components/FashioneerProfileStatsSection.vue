<template>
  <BaseCard ui-key="card:profile-stats">
    <div class="row q-col-gutter-sm">
      <div class="col-4">
        <div class="text-caption text-grey-7">Jobs</div>
        <div class="text-subtitle1 text-weight-medium">{{ jobsCount }}</div>
      </div>
      <div class="col-4">
        <div class="text-caption text-grey-7">Rating</div>
        <div class="text-subtitle1 text-weight-medium">{{ profile?.rating ?? '—' }}</div>
      </div>
      <div class="col-4">
        <div class="text-caption text-grey-7">Completion</div>
        <div class="text-subtitle1 text-weight-medium">92%</div>
      </div>
    </div>
  </BaseCard>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import BaseCard from 'components/base/BaseCard.vue';
import { jobsApi } from 'src/services/api/jobsApi';
import { passThroughMiddleware, useRequest } from 'src/services/alova';
import type { FashioneerProfile } from 'src/types/domain';

// TODO: Implement completion rate and other stats based on real data
const { profile } = defineProps<{
  profile: FashioneerProfile;
}>();

// TODO: This is a placeholder until we have an endpoint for fetching jobs by profile
const { data: jobsResponse } = useRequest(jobsApi.fetchJobs({ fashioneerId: profile.id }), {
  middleware: passThroughMiddleware,
  initialData: [],
});
const jobsCount = computed(() => jobsResponse.value.length);
</script>
