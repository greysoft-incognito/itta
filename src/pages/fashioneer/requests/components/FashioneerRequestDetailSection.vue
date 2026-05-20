<template>
  <section class="itta-section">
    <BaseCard v-if="request" :title="request.title" ui-key="card:request-detail">
      <div class="text-caption text-grey-7">{{ request.notes }}</div>
      <div class="row q-gutter-xs q-mt-sm">
        <TagPill v-for="design in attachedDesigns" :key="design.id" type="design" :label="design.tag ?? design.title" />
        <TagPill v-if="request.attachedFabricTag" type="fabric" :label="request.attachedFabricTag" />
      </div>
      <div v-if="request.fabricIntent" class="text-caption text-grey-7 q-mt-sm">
        Fabric intent: {{ request.fabricIntent }}
      </div>
      <div v-if="request.images?.length" class="row q-col-gutter-sm q-mt-sm">
        <div v-for="img in request.images" :key="img" class="col-6">
          <q-img :src="img" ratio="1" />
        </div>
      </div>
      <div v-if="request.attachedFabricImage" class="q-mt-sm">
        <q-img :src="request.attachedFabricImage" ratio="1" />
      </div>
    </BaseCard>
    <BaseCard title="Place a bid" ui-key="card:bid-form" class="q-mt-md">
      <div class="q-gutter-sm">
        <BaseInput v-model="amount" label="Bid amount" type="number" />
        <BaseInput v-model="durationDays" label="Proposed duration (days)" type="number" />
        <BaseInput v-model="message" label="Message" type="textarea" autogrow />
        <BaseButton label="Submit bid" @click="submitBid" />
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
import TagPill from 'components/base/TagPill.vue';
import { designsApi } from 'src/services/api/designsApi';
import { requestsApi } from 'src/services/api/requestsApi';
import { bidsApi } from 'src/services/api/bidsApi';
import { activityApi } from 'src/services/api/activityApi';
import { authRequiredMiddleware, passThroughMiddleware, useRequest } from 'src/services/alova';
import type { Bid, DesignItem } from 'src/types/domain';

const route = useRoute();
const requestId = computed(() => route.params.id as string);
const { data: requestResponse } = useRequest(() => requestsApi.fetchRequestDetail(requestId.value), {
  middleware: authRequiredMiddleware,
});
const { data: designsResponse } = useRequest(designsApi.fetchDesigns(), {
  middleware: passThroughMiddleware,
  initialData: [],
});
const { send: createBid } = useRequest((payload) => bidsApi.createBid(payload), {
  immediate: false,
  middleware: passThroughMiddleware,
});
const { send: createActivity } = useRequest((payload) => activityApi.createActivity(payload), {
  immediate: false,
  middleware: passThroughMiddleware,
});

const request = computed(() => requestResponse.value);
const attachedDesigns = computed(() =>
  (designsResponse.value as DesignItem[]).filter((item) => request.value?.attachedDesignIds?.includes(item.id))
);

const amount = ref('');
const durationDays = ref('');
const message = ref('');

async function submitBid() {
  if (!request.value) return;
  const bid: Bid = {
    id: `bid-${Date.now()}`,
    requestId: request.value.id,
    fashioneerId: 'fash-101',
    fashioneerName: 'Esther Adebayo',
    amount: Number(amount.value) || 0,
    durationDays: Number(durationDays.value) || 7,
    message: message.value,
    createdAt: new Date().toISOString().slice(0, 10),
  };
  await createBid(bid);
  await createActivity({ type: 'BID_RECEIVED', title: 'Bid submitted', description: request.value.title, icon: 'local_offer' });
  amount.value = '';
  durationDays.value = '';
  message.value = '';
}
</script>
