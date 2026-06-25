<script setup lang="ts">
import { computed } from 'vue';
import { formatNaira } from '@/utils/format';
import { squareImage } from '@/utils/images';
import type { Fabric } from '@/types/domain';

interface Props {
  fabric: Fabric;
}
const props = defineProps<Props>();
// Prefer the fabric's real image; fall back to a deterministic placeholder.
const imageSrc = computed(
  () =>
    props.fabric.imageUrl || props.fabric.images?.[0] || squareImage(`fabric-${props.fabric.id}`),
);
</script>

<template>
  <article
    class="w-[110px] flex-shrink-0 cursor-pointer transition-transform hover:-translate-y-0.5"
  >
    <div class="w-[110px] h-[110px] rounded-md relative overflow-hidden mb-2 bg-warm">
      <img
        :src="imageSrc"
        :alt="fabric.name"
        loading="lazy"
        class="absolute inset-0 w-full h-full object-cover"
      />
    </div>
    <div class="text-[11px] font-bold text-ink-1 truncate">{{ fabric.name }}</div>
    <div class="text-[10px] font-bold text-ink-1">
      {{ formatNaira(fabric.pricePerUnit, { compact: true }) }}/{{
        fabric.unit === '5 yards' ? '5 yd' : fabric.unit.slice(0, 2)
      }}
    </div>
  </article>
</template>
