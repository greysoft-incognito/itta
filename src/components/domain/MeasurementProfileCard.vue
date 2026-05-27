<script setup lang="ts">
import { computed } from 'vue';
import { completionPercent } from '@/data/measurements-mock';
import { formatTimeAgo } from '@/utils/format';
import type { MeasurementProfile } from '@/types/domain';

interface Props {
  profile: MeasurementProfile;
}
const props = defineProps<Props>();
defineEmits<{
  open: [id: string];
  makeDefault: [id: string];
}>();

const pct = computed(() => completionPercent(props.profile));
const filled = computed(() => Object.values(props.profile.values).filter((v) => v != null).length);
</script>

<template>
  <article
    class="bg-white border border-line rounded-card p-4 shadow-card cursor-pointer transition-colors hover:border-gold"
    @click="$emit('open', profile.id)"
  >
    <header class="flex items-center justify-between mb-2.5">
      <div class="flex items-center gap-2">
        <h3 class="font-display text-base font-bold text-ink-1">{{ profile.label }}</h3>
        <span
          v-if="profile.isDefault"
          class="text-[9px] font-extrabold tracking-wider px-2 py-0.5 rounded-md bg-gold-light text-gold-dark"
          >DEFAULT</span
        >
      </div>
      <button
        v-if="!profile.isDefault"
        type="button"
        class="text-[11px] font-bold text-navy-4 hover:text-navy-1"
        @click.stop="$emit('makeDefault', profile.id)"
      >
        Set as default
      </button>
    </header>
    <div class="h-1 bg-warm rounded-full overflow-hidden mb-2">
      <div
        class="h-full transition-all duration-300"
        :class="pct >= 100 ? 'bg-teal' : 'bg-gold'"
        :style="{ width: `${pct}%` }"
      />
    </div>
    <div class="flex items-center justify-between text-[11px]">
      <span class="text-ink-3">
        {{ filled }} of 6 measured · {{ profile.unitPreference }}
      </span>
      <span class="text-ink-3">Updated {{ formatTimeAgo(profile.updatedAt) }}</span>
    </div>
  </article>
</template>
