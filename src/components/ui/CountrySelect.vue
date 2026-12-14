<script setup lang="ts">
import { countries } from '@/utils/countries';

defineProps<{ modelValue: string }>();
const emit = defineEmits<{ 'update:modelValue': [country: string] }>();
</script>

<template>
  <select
    :value="modelValue"
    class="w-full bg-white border border-cui-line rounded-btn px-4 py-3 text-sm text-cui-ink"
    @change="emit('update:modelValue', ($event.target as HTMLSelectElement).value)"
  >
    <option v-if="modelValue && !countries.includes(modelValue)" :value="modelValue">
      {{ modelValue }}
    </option>
    <option v-for="country in countries" :key="country">{{ country }}</option>
  </select>
</template>
