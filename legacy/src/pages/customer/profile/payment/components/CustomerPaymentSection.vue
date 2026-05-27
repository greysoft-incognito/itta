<template>
  <section class="itta-section">
    <BaseCard ui-key="card:payment-methods">
      <div class="text-caption text-grey-7">
        Manage how you pay for fabrics and marketplace orders.
      </div>
      <div class="q-mt-sm">
        <div v-for="(method, index) in methods" :key="method.id">
          <div class="row items-center justify-between q-py-sm">
            <div class="row items-center q-gutter-sm">
              <q-icon name="credit_card" size="20px" />
              <div>
                <div class="text-body2 text-weight-medium">{{ method.label }}</div>
                <div class="text-caption text-grey-7">{{ method.masked }}</div>
              </div>
            </div>
            <q-badge
              v-if="method.default"
              color="primary"
              text-color="white"
              label="Default"
            />
          </div>
          <q-separator v-if="index < methods.length - 1" />
        </div>
      </div>
      <BaseButton class="q-mt-sm" type="ghost" label="Add payment method" @click="addMethod" />
    </BaseCard>
  </section>
</template>

<script setup lang="ts">
import { useQuasar } from 'quasar';
import BaseButton from 'components/base/BaseButton.vue';
import BaseCard from 'components/base/BaseCard.vue';

const $q = useQuasar();

const methods = [
  { id: 'pm-1', label: 'Visa Card', masked: '**** 2214', default: true },
  { id: 'pm-2', label: 'Mastercard', masked: '**** 9812', default: false },
];

function addMethod() {
  $q.notify({
    message: 'Payment setup will connect to backend provider soon.',
    color: 'primary',
    textColor: 'white',
    position: 'bottom',
  });
}
</script>
