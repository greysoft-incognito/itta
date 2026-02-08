<template>
  <section class="itta-section">
    <BaseCard ui-key="card:help-center-search">
      <BaseInput v-model="query" label="Search help topics" />
    </BaseCard>

    <BaseCard class="q-mt-sm" ui-key="card:help-center-faq">
      <q-expansion-item
        v-for="item in filteredFaqs"
        :key="item.id"
        :label="item.question"
        dense
        expand-separator
      >
        <div class="q-pb-sm text-caption text-grey-7">{{ item.answer }}</div>
      </q-expansion-item>
      <div v-if="!filteredFaqs.length" class="text-caption text-grey-7">
        No help topic matches your search.
      </div>
    </BaseCard>
  </section>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import BaseCard from 'components/base/BaseCard.vue';
import BaseInput from 'components/base/BaseInput.vue';

const query = ref('');

const faqs = [
  {
    id: 'faq-1',
    question: 'How do I create a sew request?',
    answer: 'Open New request, attach design or references, then publish to receive bids.',
  },
  {
    id: 'faq-2',
    question: 'Can I use my own fabric?',
    answer: 'Yes. Attach a fabric image or fabric tag when creating your request.',
  },
  {
    id: 'faq-3',
    question: 'How do I track job progress?',
    answer: 'Open Jobs and check timeline updates from the selected fashioneer.',
  },
  {
    id: 'faq-4',
    question: 'How do bids work?',
    answer: 'Fashioneers submit amount and duration. You compare and accept one bid.',
  },
];

const filteredFaqs = computed(() => {
  const term = query.value.trim().toLowerCase();
  if (!term) return faqs;
  return faqs.filter(
    (item) =>
      item.question.toLowerCase().includes(term) ||
      item.answer.toLowerCase().includes(term)
  );
});
</script>
