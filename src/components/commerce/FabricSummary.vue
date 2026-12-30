<script setup lang="ts">
import { computed } from 'vue';
import { formatNaira } from '@/utils/format';
import { squareImage } from '@/utils/images';
import { fabricAmount } from '@/utils/request-fabric';
import type { RequestFabric } from '@/types/domain';

const props = defineProps<{ fabric: RequestFabric }>();

const image = computed(
  () => props.fabric.imageUrl || squareImage(`market-${props.fabric.listingId}`),
);
</script>

<template>
  <div class="flex items-center gap-3 min-w-0">
    <img
      :src="image"
      :alt="fabric.name"
      class="w-14 h-14 rounded-[10px] object-cover bg-cui-panel shrink-0"
    />
    <div class="min-w-0 flex-1">
      <div class="text-sm font-bold text-cui-ink truncate">{{ fabric.name }}</div>
      <div class="text-xs text-cui-mute mt-0.5">{{ fabricAmount(fabric) }}</div>
      <div class="text-sm text-cui-ink mt-0.5 tabular-nums">
        {{ formatNaira(fabric.unitPrice * fabric.quantity) }}
      </div>
    </div>
    <slot />
  </div>
</template>
