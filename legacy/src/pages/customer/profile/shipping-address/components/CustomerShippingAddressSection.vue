<template>
  <section class="itta-section">
    <BaseCard ui-key="card:shipping-addresses">
      <div class="text-caption text-grey-7">
        Delivery addresses for marketplace orders and fittings.
      </div>
      <div class="q-mt-sm">
        <div v-for="(address, index) in addresses" :key="address.id">
          <div class="row items-start justify-between q-py-sm">
            <div>
              <div class="text-body2 text-weight-medium">{{ address.label }}</div>
              <div class="text-caption text-grey-7">{{ address.line }}</div>
              <div class="text-caption text-grey-7">{{ address.city }}</div>
            </div>
            <q-badge
              v-if="address.default"
              color="primary"
              text-color="white"
              label="Default"
            />
          </div>
          <q-separator v-if="index < addresses.length - 1" />
        </div>
      </div>
      <BaseButton class="q-mt-sm" type="ghost" label="Add new address" @click="addAddress" />
    </BaseCard>
  </section>
</template>

<script setup lang="ts">
import { useQuasar } from 'quasar';
import BaseButton from 'components/base/BaseButton.vue';
import BaseCard from 'components/base/BaseCard.vue';

const $q = useQuasar();

const addresses = [
  {
    id: 'ad-1',
    label: 'Home',
    line: '14 Adeola Drive, Lekki Phase 1',
    city: 'Lagos, Nigeria',
    default: true,
  },
  {
    id: 'ad-2',
    label: 'Office',
    line: '5 Isaac John Street, GRA',
    city: 'Ikeja, Lagos',
    default: false,
  },
];

function addAddress() {
  $q.notify({
    message: 'Address form scaffolded. Backend save will follow.',
    color: 'primary',
    textColor: 'white',
    position: 'bottom',
  });
}
</script>
