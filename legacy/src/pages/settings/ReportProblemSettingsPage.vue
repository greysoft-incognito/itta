<template>
  <q-page class="itta-page">
    <section class="itta-section">
      <BaseCard ui-key="card:report-problem">
        <div class="text-caption text-grey-7">
          Tell us what went wrong and we will follow up.
        </div>
        <div class="q-gutter-sm q-mt-sm">
          <BaseInput v-model="subject" label="Subject" />
          <BaseInput v-model="details" label="Details" type="textarea" autogrow />
          <BaseButton label="Send report" @click="submit" />
        </div>
      </BaseCard>
    </section>
  </q-page>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { useQuasar } from 'quasar';
import BaseButton from 'components/base/BaseButton.vue';
import BaseCard from 'components/base/BaseCard.vue';
import BaseInput from 'components/base/BaseInput.vue';

const $q = useQuasar();

const subject = ref('');
const details = ref('');

function submit() {
  if (!subject.value.trim() || !details.value.trim()) {
    $q.notify({
      message: 'Please add both subject and details.',
      color: 'negative',
      textColor: 'white',
      position: 'bottom',
    });
    return;
  }

  $q.notify({
    message: 'Report sent. Thanks for the details.',
    color: 'positive',
    textColor: 'white',
    position: 'bottom',
  });

  subject.value = '';
  details.value = '';
}
</script>
