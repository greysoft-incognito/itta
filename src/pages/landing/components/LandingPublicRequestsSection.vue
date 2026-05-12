<template>
  <section class="itta-section itta-home-rail-section">
    <div class="itta-section-head">
      <div>
        <div class="itta-section-kicker">Live demand</div>
        <div class="text-h6 text-weight-bold">Public request previews</div>
        <div class="text-body2 text-grey-7">
          Visible demand gives the homepage urgency and reminds users this is a two-sided service marketplace.
        </div>
      </div>
      <BaseButton type="text" label="Explore requests" to="/auth" />
    </div>
    <div class="itta-rail-wrap">
      <div class="row no-wrap scroll q-gutter-sm q-mt-sm itta-rail">
        <BaseCard
          v-for="request in requests"
          :key="request.title"
          ui-key="card:request-preview"
          class="itta-rail-card itta-rail-card--request"
        >
          <div class="row items-center justify-between">
            <div class="text-body2 text-weight-bold">{{ request.title }}</div>
            <q-badge rounded color="primary">{{ request.bids }} bids</q-badge>
          </div>
          <div class="text-caption text-grey-7 q-mt-xs">{{ request.location }}</div>
          <div class="text-caption text-grey-7">{{ request.budget }}</div>
          <div class="itta-request-tags q-mt-sm">
            <q-chip dense class="itta-request-tag">{{ request.fabric }}</q-chip>
            <q-chip dense class="itta-request-tag">{{ request.turnaround }}</q-chip>
          </div>
          <BaseButton class="q-mt-sm" type="ghost" label="Bid to sew" to="/auth" />
        </BaseCard>
      </div>
      <div class="itta-rail-arrow">
        <q-icon name="chevron_right" />
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import BaseButton from 'components/base/BaseButton.vue';
import BaseCard from 'components/base/BaseCard.vue';

const requests = [
  {
    title: 'Wedding guest dress',
    location: 'Lagos',
    bids: 6,
    budget: 'Budget: N 85k to N 120k',
    fabric: 'Lace preferred',
    turnaround: '12 day target',
  },
  {
    title: 'Casual kaftan',
    location: 'Ibadan',
    bids: 3,
    budget: 'Budget: N 35k to N 50k',
    fabric: 'Customer can source',
    turnaround: '7 day target',
  },
  {
    title: 'Ankara set',
    location: 'Abuja',
    bids: 4,
    budget: 'Budget: N 60k to N 80k',
    fabric: 'Ankara market option',
    turnaround: '10 day target',
  },
];
</script>
