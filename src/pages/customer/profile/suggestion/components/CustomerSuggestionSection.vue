<template>
  <section class="itta-section">
    <BaseCard ui-key="card:suggestion-form">
      <div class="text-caption text-grey-7">
        Share improvements that can make requests and jobs easier for you.
      </div>
      <div class="q-gutter-sm q-mt-sm">
        <BaseInput v-model="subject" label="Subject" />
        <BaseSelect
          v-model="category"
          label="Category"
          :options="categoryOptions"
          :emit-value="true"
          :map-options="true"
        />
        <BaseInput v-model="details" label="Details" type="textarea" autogrow />
        <BaseButton label="Submit suggestion" @click="submitSuggestion" />
      </div>
    </BaseCard>
  </section>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { useQuasar } from 'quasar';
import BaseButton from 'components/base/BaseButton.vue';
import BaseCard from 'components/base/BaseCard.vue';
import BaseInput from 'components/base/BaseInput.vue';
import BaseSelect from 'components/base/BaseSelect.vue';

const $q = useQuasar();

const subject = ref('');
const category = ref('feature');
const details = ref('');

const categoryOptions = [
  { label: 'Feature request', value: 'feature' },
  { label: 'UI/UX feedback', value: 'ui' },
  { label: 'Performance', value: 'performance' },
  { label: 'Bug report', value: 'bug' },
];

function submitSuggestion() {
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
    message: 'Suggestion submitted. Thanks for the feedback.',
    color: 'positive',
    textColor: 'white',
    position: 'bottom',
  });

  subject.value = '';
  category.value = 'feature';
  details.value = '';
}
</script>
