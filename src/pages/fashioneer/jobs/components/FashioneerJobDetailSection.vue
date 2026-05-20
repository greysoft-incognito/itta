<template>
  <section class="itta-section">
    <JobCard v-if="job" :job="job" :show-action="false" />
    <BaseCard v-if="job" title="Update status" ui-key="card:status" class="q-mt-md">
      <BaseSelect
        v-model="status"
        label="Status"
        :options="statusOptions"
        :emit-value="true"
        :map-options="true"
      />
      <BaseButton label="Update" class="q-mt-sm" @click="updateStatus" />
    </BaseCard>
    <BaseCard v-if="job" title="Update progress" ui-key="card:progress" class="q-mt-md">
      <BaseSelect
        v-model="progressPreset"
        label="Progress preset"
        :options="presetOptions"
        :emit-value="true"
        :map-options="true"
      />
      <BaseInput v-model="progressNote" label="Optional note" type="textarea" autogrow />
      <MediaUploader label="Upload progress photos" @update:files="setProgressFiles" />
      <BaseButton label="Add update" class="q-mt-sm" @click="addProgress" />
    </BaseCard>
    <ProgressTimeline v-if="job" :updates="job.progressUpdates ?? []" class="q-mt-md" />
    <BaseCard v-if="job" title="Request extension" ui-key="card:extension" class="q-mt-md">
      <BaseInput v-model="extensionDate" label="New delivery date" type="date" />
      <BaseButton label="Request" class="q-mt-sm" @click="requestExtension" />
      <div class="text-caption text-grey-7 q-mt-sm">
        Extension can be requested once and must not exceed the hard stop date.
      </div>
    </BaseCard>
  </section>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRoute } from 'vue-router';
import BaseButton from 'components/base/BaseButton.vue';
import BaseCard from 'components/base/BaseCard.vue';
import BaseInput from 'components/base/BaseInput.vue';
import BaseSelect from 'components/base/BaseSelect.vue';
import MediaUploader from 'components/base/MediaUploader.vue';
import JobCard from 'components/domain/JobCard.vue';
import ProgressTimeline from 'components/domain/ProgressTimeline.vue';
import { jobsApi } from 'src/services/api/jobsApi';
import { activityApi } from 'src/services/api/activityApi';
import { passThroughMiddleware, useRequest } from 'src/services/alova';
import type { Job, JobStatus, ProgressUpdate } from 'src/types/domain';
import { progressPresets } from 'src/utils/progress-presets';

const route = useRoute();
const { data: jobsResponse } = useRequest(jobsApi.fetchJobs(), {
  middleware: passThroughMiddleware,
  initialData: [],
});
const { send: updateJobStatus } = useRequest(
  (id: string, value: JobStatus) => jobsApi.updateJobStatus(id, value),
  { immediate: false, middleware: passThroughMiddleware },
);
const { send: requestJobExtension } = useRequest(
  (id: string, value: string) => jobsApi.requestExtension(id, value),
  { immediate: false, middleware: passThroughMiddleware },
);
const { send: addJobProgressUpdate } = useRequest(
  (id: string, value: ProgressUpdate) => jobsApi.addProgressUpdate(id, value),
  { immediate: false, middleware: passThroughMiddleware },
);
const { send: createActivity } = useRequest((payload) => activityApi.createActivity(payload), {
  immediate: false,
  middleware: passThroughMiddleware,
});

const job = computed(() => (jobsResponse.value as Job[]).find((item) => item.id === route.params.id));
const status = ref<JobStatus>(job.value?.status ?? 'pending');
const extensionDate = ref('');
const progressPreset = ref('');
const progressNote = ref('');
const progressFiles = ref<File[]>([]);

const statusOptions = [
  { label: 'Pending acceptance', value: 'pending' },
  { label: 'In progress', value: 'in_progress' },
  { label: 'Ready for fitting', value: 'ready_for_fitting' },
  { label: 'Completed', value: 'completed' },
];

const presetOptions = computed(() =>
  progressPresets.map((preset) => ({ label: preset, value: preset }))
);

async function updateStatus() {
  const response = await updateJobStatus(route.params.id as string, status.value);
  const index = (jobsResponse.value as Job[]).findIndex((item) => item.id === response.id);
  if (index >= 0) jobsResponse.value[index] = response;
}

async function requestExtension() {
  if (extensionDate.value) {
    await requestJobExtension(route.params.id as string, extensionDate.value);
  }
}

function setProgressFiles(files: File[]) {
  progressFiles.value = files;
}

async function addProgress() {
  if (!job.value || !progressPreset.value) return;
  const response = await addJobProgressUpdate(job.value.id, {
    id: `prog-${Date.now()}`,
    jobId: job.value.id,
    preset: progressPreset.value,
    note: progressNote.value || undefined,
    photos: progressFiles.value.map((file) => URL.createObjectURL(file)),
    createdAt: new Date().toISOString().slice(0, 10),
  });
  const index = (jobsResponse.value as Job[]).findIndex((item) => item.id === response.id);
  if (index >= 0) jobsResponse.value[index] = response;
  await createActivity({
    type: 'JOB_PROGRESS_UPDATED',
    title: 'Progress updated',
    description: progressPreset.value,
    icon: 'timeline',
  });
  progressPreset.value = '';
  progressNote.value = '';
  progressFiles.value = [];
}
</script>
