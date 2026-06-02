<script setup lang="ts">
import { ref } from 'vue';
import BackButton from '@/components/layout/BackButton.vue';
import AppToggle from '@/components/ui/AppToggle.vue';
import { useUiStore } from '@/stores/ui';

const ui = useUiStore();

const visibility = ref<'public' | 'followers'>('public');
const showMeasurements = ref(false);
const allowMessages = ref(true);

function exportData() {
  ui.toast('Data export requested — we\'ll email you a link', 'info');
}
</script>

<template>
  <section class="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-line px-5 pt-3.5 pb-3 flex items-center justify-between">
    <BackButton fallback="/settings" />
    <h1 class="text-base font-bold text-ink-1">Privacy &amp; data</h1>
    <span class="w-9 h-9" />
  </section>

  <section class="px-5 py-4">
    <div class="text-[10px] font-bold text-ink-3 tracking-wider mb-2">PROFILE VISIBILITY</div>
    <div class="itta-card overflow-hidden mb-5">
      <button
        type="button"
        class="w-full flex items-center justify-between px-4 py-3.5 text-left hover:bg-warm transition-colors"
        @click="visibility = 'public'"
      >
        <div>
          <div class="text-sm font-semibold text-ink-1">Public</div>
          <div class="text-[12px] text-ink-3">Anyone on Itta can find you</div>
        </div>
        <svg v-if="visibility === 'public'" viewBox="0 0 24 24" class="w-4 h-4 stroke-teal fill-none" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="20 6 9 17 4 12" />
        </svg>
      </button>
      <button
        type="button"
        class="w-full flex items-center justify-between px-4 py-3.5 text-left border-t border-line hover:bg-warm transition-colors"
        @click="visibility = 'followers'"
      >
        <div>
          <div class="text-sm font-semibold text-ink-1">Followers only</div>
          <div class="text-[12px] text-ink-3">Only people you approve see your activity</div>
        </div>
        <svg v-if="visibility === 'followers'" viewBox="0 0 24 24" class="w-4 h-4 stroke-teal fill-none" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="20 6 9 17 4 12" />
        </svg>
      </button>
    </div>

    <div class="grid gap-2.5 mb-5">
      <div class="itta-card p-4 flex items-center justify-between">
        <div class="pr-4">
          <div class="text-sm font-bold text-ink-1">Show measurements on requests</div>
          <div class="text-[12px] text-ink-3 mt-0.5">Only the booked fashioner ever sees these</div>
        </div>
        <AppToggle v-model="showMeasurements" />
      </div>
      <div class="itta-card p-4 flex items-center justify-between">
        <div class="pr-4">
          <div class="text-sm font-bold text-ink-1">Allow direct messages</div>
          <div class="text-[12px] text-ink-3 mt-0.5">From fashioners you haven't booked yet</div>
        </div>
        <AppToggle v-model="allowMessages" />
      </div>
    </div>

    <div class="text-[10px] font-bold text-ink-3 tracking-wider mb-2">YOUR DATA</div>
    <button
      type="button"
      class="w-full itta-card px-4 py-3.5 flex items-center justify-between hover:border-gold transition-colors"
      @click="exportData"
    >
      <div class="text-left">
        <div class="text-sm font-semibold text-ink-1">Request data export</div>
        <div class="text-[12px] text-ink-3">A copy of everything Itta has about you</div>
      </div>
      <span class="text-lg text-ink-3">›</span>
    </button>
  </section>
</template>
