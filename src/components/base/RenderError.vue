<template>
  <div v-if="messages.length" class="itta-render-error text-caption text-negative" role="alert">
    <div v-for="message in messages" :key="message">{{ message }}</div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { getApiErrorMessages } from 'src/services/api/apiError';

interface Props {
  errors?: unknown;
  msg?: string | undefined;
  field?: string | string[] | undefined;
}

const props = defineProps<Props>();

const messages = computed(() => {
  const apiMessages = getApiErrorMessages(props.errors, props.field);

  if (apiMessages.length) return apiMessages;
  if (props.field) return [];
  return props.msg ? [props.msg] : [];
});
</script>

<style scoped>
.itta-render-error {
  line-height: 1.35;
}
</style>
