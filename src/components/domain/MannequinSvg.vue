<script setup lang="ts">
import type { MeasurementZone } from '@/types/domain';
import { ZONES } from '@/data/measurement-zones';

interface Props {
  measured: Partial<Record<MeasurementZone, number>>;
  activeZone?: MeasurementZone | null;
}
defineProps<Props>();
defineEmits<{ tap: [zone: MeasurementZone] }>();
</script>

<template>
  <svg
    width="160"
    height="380"
    viewBox="0 0 160 380"
    xmlns="http://www.w3.org/2000/svg"
    class="select-none"
  >
    <!-- Body silhouette (stylised, gender-neutral) -->
    <g fill="#D4CDB8" stroke="#A89C7E" stroke-width="0.8">
      <ellipse cx="80" cy="36" rx="20" ry="24" />
      <path d="M70 60Q80 64 90 60L92 76Q80 80 68 76Z" />
      <path
        d="M50 80Q80 76 110 80Q116 96 116 120Q116 140 110 152L50 152Q44 140 44 120Q44 96 50 80Z"
      />
      <path
        d="M56 152L104 152Q100 180 96 200Q94 216 92 232L68 232Q66 216 64 200Q60 180 56 152Z"
      />
      <path d="M32 88Q22 110 18 140Q16 168 20 196Q24 218 28 230" />
      <path d="M128 88Q138 110 142 140Q144 168 140 196Q136 218 132 230" />
      <ellipse cx="22" cy="234" rx="6" ry="9" />
      <ellipse cx="138" cy="234" rx="6" ry="9" />
      <path d="M64 232Q60 270 56 308Q54 332 56 354" />
      <path d="M68 232Q72 270 72 308Q72 332 68 354" />
      <path d="M56 354Q54 360 60 364L72 364Q74 360 68 354Z" />
      <path d="M92 232Q88 270 88 308Q88 332 92 354" />
      <path d="M96 232Q100 270 104 308Q106 332 104 354" />
      <path d="M92 354Q86 360 92 364L104 364Q110 360 104 354Z" />
    </g>

    <!-- Tappable zone dots -->
    <g
      v-for="z in ZONES"
      :key="z.zone"
      class="cursor-pointer"
      role="button"
      :aria-label="z.label"
      @click="$emit('tap', z.zone)"
    >
      <!-- pulse ring (only when not measured) -->
      <circle
        v-if="measured[z.zone] == null"
        :cx="z.x"
        :cy="z.y"
        r="8"
        fill="rgba(201,168,76,0.3)"
        class="zone-pulse"
      />
      <!-- dot -->
      <circle
        :cx="z.x"
        :cy="z.y"
        r="6"
        :fill="
          measured[z.zone] != null
            ? 'rgba(29,158,117,0.85)'
            : activeZone === z.zone
              ? '#C9A84C'
              : 'rgba(201,168,76,0.6)'
        "
        :stroke="measured[z.zone] != null ? '#1D9E75' : '#C9A84C'"
        stroke-width="1"
      />
      <!-- check mark when measured -->
      <polyline
        v-if="measured[z.zone] != null"
        :points="`${z.x - 2.5},${z.y} ${z.x - 0.5},${z.y + 2.2} ${z.x + 3},${z.y - 2}`"
        fill="none"
        stroke="white"
        stroke-width="1.4"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
    </g>
  </svg>
</template>

<style scoped>
.zone-pulse {
  animation: zpulse 2s ease-in-out infinite;
  transform-origin: center;
  transform-box: fill-box;
}
@keyframes zpulse {
  0%,
  100% {
    opacity: 0.4;
    r: 8;
  }
  50% {
    opacity: 0.1;
    r: 13;
  }
}
</style>
