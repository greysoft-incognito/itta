<template>
  <BaseCard ui-key="card:profile-services">
    <div class="text-subtitle1 text-weight-medium">Profile services</div>
    <div class="row q-col-gutter-sm q-mt-sm">
      <div class="col-6" v-for="item in serviceItems" :key="item.label">
        <q-btn flat no-caps class="full-width itta-service-item" @click="openItem(item.label)">
          <span class="itta-service-item__content">
            <span class="itta-service-item__main">
              <q-icon :name="item.icon" size="18px" />
              <span class="text-caption text-weight-medium">{{ item.label }}</span>
            </span>
          </span>
        </q-btn>
      </div>
    </div>
  </BaseCard>
</template>

<script setup lang="ts">
import { useRouter } from 'vue-router';
import BaseCard from 'components/base/BaseCard.vue';

const router = useRouter();

const serviceItems = [
  { icon: 'payments', label: 'Payment' },
  { icon: 'location_on', label: 'Shipping Address' },
  { icon: 'support_agent', label: 'Help Center' },
  { icon: 'lightbulb', label: 'Suggestion' },
];

function openItem(label: string) {
  const routeByLabel: Record<string, string> = {
    Payment: '/customer/profile/payment',
    'Shipping Address': '/customer/profile/shipping-address',
    'Help Center': '/customer/profile/help-center',
    Suggestion: '/customer/profile/suggestion',
  };
  const target = routeByLabel[label];
  if (target) {
    void router.push(target);
  }
}
</script>
