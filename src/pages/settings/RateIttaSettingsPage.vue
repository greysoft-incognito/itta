<template>
  <q-page class="itta-page">
    <section class="itta-section">
      <BaseCard ui-key="card:rate-itta">
        <div class="text-subtitle1 text-weight-medium">Rate Itta</div>
        <div class="text-caption text-grey-7 q-mt-sm">
          Tell us how your experience has been so far.
        </div>
        <div class="q-mt-md">
          <q-rating v-model="rating" size="24px" color="primary" />
        </div>
        <BaseButton class="q-mt-md" label="Submit rating" @click="submit" />
      </BaseCard>
    </section>
  </q-page>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { useQuasar } from 'quasar';
import BaseButton from 'components/base/BaseButton.vue';
import BaseCard from 'components/base/BaseCard.vue';

const $q = useQuasar();
const rating = ref(0);

function submit() {
  if (!rating.value) {
    $q.notify({
      message: 'Please select a rating first.',
      color: 'negative',
      textColor: 'white',
      position: 'bottom',
    });
    return;
  }

  $q.notify({
    message: 'Thanks for rating Itta.',
    color: 'positive',
    textColor: 'white',
    position: 'bottom',
  });

  rating.value = 0;
}
</script>
