<script setup lang="ts">
import AppBottomSheet from '@/components/ui/AppBottomSheet.vue';
import FabricBrowser from './FabricBrowser.vue';
import type { RequestFabric } from '@/types/domain';

defineProps<{ modelValue: boolean }>();
const emit = defineEmits<{
  'update:modelValue': [open: boolean];
  select: [fabric: RequestFabric];
}>();

function select(fabric: RequestFabric) {
  emit('select', fabric);
  emit('update:modelValue', false);
}
</script>

<template>
  <AppBottomSheet
    :model-value="modelValue"
    title="Pick a fabric"
    sub="From sellers on the Itta marketplace"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <FabricBrowser v-if="modelValue" @select="select" />
  </AppBottomSheet>
</template>
