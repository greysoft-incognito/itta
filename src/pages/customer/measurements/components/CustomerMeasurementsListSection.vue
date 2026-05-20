<template>
  <section class="itta-section">
    <div class="text-subtitle1 text-weight-medium">Saved measurements</div>
    <div class="q-mt-sm">
      <MeasurementCard
        v-for="record in measurements"
        :key="record.id"
        :record="record"
      />
    </div>
    <div v-if="!measurements.length" class="text-caption text-grey-7 q-mt-md">
      No measurements yet. Add your first measurement set.
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import MeasurementCard from 'components/domain/MeasurementCard.vue';
import { measurementsApi } from 'src/services/api/measurementsApi';
import { authRequiredMiddleware, useRequest } from 'src/services/alova';

const { data: measurementsResponse } = useRequest(measurementsApi.fetchMeasurements(), {
  middleware: authRequiredMiddleware,
  initialData: [],
});
const measurements = computed(() => measurementsResponse.value);
</script>
