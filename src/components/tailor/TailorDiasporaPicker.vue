<script setup lang="ts">
// Tui control for listing a design in the Diaspora market: an opt-in switch
// plus, when on, the season the design is made for. Used on the design
// create and edit screens. Contract: itta-api diaspora support, live since 2026-11-17.
import { SEASON_OPTIONS } from '@/utils/diaspora';
import type { DesignSeason } from '@/types/domain';

defineProps<{ diaspora: boolean; season: DesignSeason }>();
defineEmits<{ 'update:diaspora': [v: boolean]; 'update:season': [v: DesignSeason] }>();
</script>

<template>
  <div>
    <span class="block text-xs leading-4 font-medium text-tui-body mb-2">Diaspora market</span>
    <button
      type="button"
      role="switch"
      :aria-checked="diaspora"
      class="tui-panel-card w-full flex items-center gap-3 text-left"
      @click="$emit('update:diaspora', !diaspora)"
    >
      <span class="flex-1 min-w-0">
        <span class="block text-sm font-semibold text-tui-ink">Available to clients abroad</span>
        <span class="tui-cap block mt-0.5">
          Shows this design in the Diaspora market. You quote shipping when a request comes in.
        </span>
      </span>
      <span
        :class="[
          'relative w-11 h-6 rounded-full transition-colors flex-shrink-0',
          diaspora ? 'bg-tui-accent' : 'bg-tui-line',
        ]"
      >
        <span
          :class="[
            'absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform',
            diaspora && 'translate-x-5',
          ]"
        />
      </span>
    </button>

    <div v-if="diaspora" class="mt-4">
      <span class="block text-xs leading-4 font-medium text-tui-body mb-2">Season</span>
      <div class="tui-seg" role="radiogroup" aria-label="Season">
        <button
          v-for="opt in SEASON_OPTIONS"
          :key="opt.value"
          type="button"
          role="radio"
          :aria-checked="season === opt.value"
          :class="['tui-seg-btn', season === opt.value && 'on']"
          @click="$emit('update:season', opt.value)"
        >
          {{ opt.label }}
        </button>
      </div>
      <p class="tui-cap mt-2">{{ SEASON_OPTIONS.find((o) => o.value === season)?.hint }}</p>
    </div>
  </div>
</template>
