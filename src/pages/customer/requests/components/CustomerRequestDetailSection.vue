<template>
  <section class="itta-section">
    <BaseCard v-if="request" :title="request.title" ui-key="card:request-detail">
      <div class="text-caption text-grey-7">{{ request.notes }}</div>
      <div class="row q-gutter-xs q-mt-sm">
        <TagPill v-for="design in attachedDesigns" :key="design.id" type="design" :label="design.tag ?? design.title" />
        <TagPill v-if="request.attachedFabricTag" type="fabric" :label="request.attachedFabricTag" />
      </div>
      <div v-if="request.attachedFabricImage" class="q-mt-sm">
        <q-img :src="request.attachedFabricImage" ratio="1" />
      </div>
    </BaseCard>
    <BaseCard title="Bids" ui-key="card:bids" class="q-mt-md">
      <div v-if="bids.length" class="row q-col-gutter-md">
        <div v-for="bid in bids" :key="bid.id" class="col-12 col-sm-6">
          <BidCard :bid="bid" @open="openBid" />
        </div>
      </div>
      <div v-else class="text-caption text-grey-7">No bids yet.</div>
    </BaseCard>
    <BaseModal
      v-model="showBid"
      title="Bid detail"
      :show-confirm="false"
      @cancel="closeBid"
    >
      <BidDetail v-if="activeBid" :bid="activeBid" @accept="acceptBid" @close="closeBid" />
    </BaseModal>
  </section>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import BaseCard from 'components/base/BaseCard.vue';
import BaseModal from 'components/base/BaseModal.vue';
import TagPill from 'components/base/TagPill.vue';
import BidCard from 'components/domain/BidCard.vue';
import BidDetail from 'components/domain/BidDetail.vue';
import { designsApi } from 'src/services/api/designsApi';
import { requestsApi } from 'src/services/api/requestsApi';
import { bidsApi } from 'src/services/api/bidsApi';
import { jobsApi } from 'src/services/api/jobsApi';
import { activityApi } from 'src/services/api/activityApi';
import { authRequiredMiddleware, passThroughMiddleware, useRequest } from 'src/services/alova';
import type { Bid, DesignItem } from 'src/types/domain';

const route = useRoute();
const router = useRouter();
const requestId = computed(() => route.params.id as string);
const { data: requestResponse } = useRequest(() => requestsApi.fetchRequestDetail(requestId.value), {
  middleware: authRequiredMiddleware,
});
const { data: bidsResponse } = useRequest(() => bidsApi.listBids(requestId.value), {
  middleware: passThroughMiddleware,
  initialData: [],
});
const { data: designsResponse } = useRequest(designsApi.fetchDesigns(), {
  middleware: passThroughMiddleware,
  initialData: [],
});
const { send: markBidViewed } = useRequest((bidId: string) => bidsApi.markViewed(bidId), {
  immediate: false,
  middleware: passThroughMiddleware,
});
const { send: createJob } = useRequest((payload) => jobsApi.createJob(payload), {
  immediate: false,
  middleware: passThroughMiddleware,
});
const { send: createActivity } = useRequest((payload) => activityApi.createActivity(payload), {
  immediate: false,
  middleware: passThroughMiddleware,
});

const request = computed(() => requestResponse.value);
const bids = computed(() => bidsResponse.value);
const attachedDesigns = computed(() =>
  (designsResponse.value as DesignItem[]).filter((item) => request.value?.attachedDesignIds?.includes(item.id))
);

const showBid = ref(false);
const activeBidId = ref('');

const activeBid = computed(() => (bids.value as Bid[]).find((item) => item.id === activeBidId.value));

async function openBid(bidId: string) {
  activeBidId.value = bidId;
  showBid.value = true;
  await markBidViewed(bidId);
  await createActivity({ type: 'BID_VIEWED', title: 'Bid viewed', description: `Viewed bid ${bidId}`, icon: 'visibility' });
}

function closeBid() {
  showBid.value = false;
}

async function acceptBid(bid: Bid) {
  if (!request.value) return;
  request.value.status = 'matched';
  const startDate = new Date().toISOString().slice(0, 10);
  const endDate = new Date(Date.now() + bid.durationDays * 86400000)
    .toISOString()
    .slice(0, 10);
  await createJob({
    id: `job-${Date.now()}`,
    title: request.value.title,
    status: 'pending',
    startDate,
    dueDate: endDate,
    endDate,
    durationDays: bid.durationDays,
    selectedBidId: bid.id,
    seweeId: 'cust-001',
    fashioneerId: bid.fashioneerId,
    customerName: 'Amina Okoye',
    fashioneerName: bid.fashioneerName,
    progressUpdates: [],
  });
  await createActivity({ type: 'BID_ACCEPTED', title: 'Bid accepted', description: bid.fashioneerName, icon: 'check' });
  showBid.value = false;
  const jobsPath = route.path.startsWith('/customer/profile/')
    ? '/customer/profile/jobs'
    : '/customer/jobs';
  await router.push(jobsPath);
}
</script>
