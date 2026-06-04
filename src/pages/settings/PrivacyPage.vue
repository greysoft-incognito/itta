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
  ui.toast('Data export requested, we\'ll email you a link', 'info');
}
</script>

<template>
  <section class="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-line px-5 pt-3.5 pb-3 flex items-center justify-between">
    <BackButton fallback="/settings" />
    <h1 class="text-base font-bold text-ink-1">Privacy &amp; data</h1>
    <span class="w-9 h-9" />
  </section>

  <div class="px-5 pt-4 pb-2 text-[10px] font-bold text-ink-3 tracking-wider">PROFILE VISIBILITY</div>
  <section class="bg-white border-y border-line/50">
    <button
      type="button"
      class="w-full flex items-center justify-between px-5 py-3.5 text-left hover:bg-warm/40 transition-colors"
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
      class="w-full flex items-center justify-between px-5 py-3.5 text-left border-t border-line/50 hover:bg-warm/40 transition-colors"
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
  </section>

  <section class="bg-white border-b border-line/50 mt-4">
    <div class="px-5 py-4 border-t border-line/50 flex items-center justify-between">
      <div class="pr-4">
        <div class="text-sm font-bold text-ink-1">Show measurements on requests</div>
        <div class="text-[12px] text-ink-3 mt-0.5">Only the booked fashioner ever sees these</div>
      </div>
      <AppToggle v-model="showMeasurements" />
    </div>
    <div class="px-5 py-4 border-t border-line/50 flex items-center justify-between">
      <div class="pr-4">
        <div class="text-sm font-bold text-ink-1">Allow direct messages</div>
        <div class="text-[12px] text-ink-3 mt-0.5">From fashioners you haven't booked yet</div>
      </div>
      <AppToggle v-model="allowMessages" />
    </div>
  </section>

  <div class="px-5 pt-4 pb-2 text-[10px] font-bold text-ink-3 tracking-wider">YOUR DATA</div>
  <button
    type="button"
    class="w-full bg-white border-y border-line/50 px-5 py-3.5 flex items-center justify-between text-left hover:bg-warm/40 transition-colors"
    @click="exportData"
  >
    <div>
      <div class="text-sm font-semibold text-ink-1">Request data export</div>
      <div class="text-[12px] text-ink-3">A copy of everything Itta has about you</div>
    </div>
    <span class="text-lg text-ink-3">›</span>
  </button>
  <div class="h-6" />
</template>
