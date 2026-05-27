<template>
  <section class="itta-section">
    <div class="itta-section-head">
      <div>
        <div class="itta-section-kicker">Source smarter</div>
        <div class="text-h6 text-weight-bold">Fabric market</div>
      </div>
      <BaseButton type="text" label="Browse Fabric Market" to="/fabrics" />
    </div>
    <div class="text-caption text-grey-7 q-mt-xs">
      Sewees can buy fabric or allow fashioneers to source using a fabric tag.
    </div>
    <div class="row q-col-gutter-sm q-mt-sm">
      <div v-for="fabric in fabrics" :key="fabric.id" class="col-6 col-sm-3">
        <FabricCard :fabric="fabric" :show-action="false" />
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import BaseButton from 'components/base/BaseButton.vue';
import FabricCard from 'components/domain/FabricCard.vue';
import { fabricsApi } from 'src/services/api/fabricsApi';
import { passThroughMiddleware, useRequest } from 'src/services/alova';

const { data: fabricsResponse } = useRequest(fabricsApi.fetchFabrics({ limit: 4 }), {
  middleware: passThroughMiddleware,
  initialData: [],
});
const fabrics = computed(() => fabricsResponse.value.slice(0, 4));
</script>
