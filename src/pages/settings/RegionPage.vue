<script setup lang="ts">
import { ref } from 'vue';
import BackButton from '@/components/layout/BackButton.vue';
import { useUiStore } from '@/stores/ui';

const ui = useUiStore();

const country = ref('Nigeria');
const currency = ref('NGN');
const language = ref('English');

const countries = ['Nigeria', 'Ghana', 'Kenya', 'South Africa', 'United Kingdom'];
const languages = ['English', 'Yorùbá', 'Hausa', 'Igbo', 'Pidgin'];

function pickCountry(c: string) {
  country.value = c;
  // Currency is locked to NGN for this build
  ui.toast(`Region set to ${c}`, 'success');
}
function pickLanguage(l: string) {
  language.value = l;
  ui.toast(`Language: ${l}`, 'success');
}
</script>

<template>
  <section class="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-line px-5 pt-3.5 pb-3 flex items-center justify-between">
    <BackButton fallback="/settings" />
    <h1 class="text-base font-bold text-ink-1">Region &amp; currency</h1>
    <span class="w-9 h-9" />
  </section>

  <div class="px-5 pt-4 pb-2 text-[10px] font-bold text-ink-3 tracking-wider">COUNTRY</div>
  <section class="bg-white border-y border-line/50">
    <button
      v-for="(c, i) in countries"
      :key="c"
      type="button"
      :class="['w-full flex items-center justify-between px-5 py-3.5 text-left hover:bg-warm/40 transition-colors', i > 0 && 'border-t border-line/50']"
      @click="pickCountry(c)"
    >
      <span class="text-sm font-semibold text-ink-1">{{ c }}</span>
      <svg v-if="country === c" viewBox="0 0 24 24" class="w-4 h-4 stroke-teal fill-none" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
        <polyline points="20 6 9 17 4 12" />
      </svg>
    </button>
  </section>

  <div class="px-5 pt-4 pb-2 text-[10px] font-bold text-ink-3 tracking-wider">CURRENCY</div>
  <section class="bg-white border-y border-line/50 px-5 py-3.5 flex items-center justify-between">
    <span class="text-sm font-semibold text-ink-1">Nigerian Naira (₦)</span>
    <span class="text-[10px] font-bold text-ink-3 bg-warm px-2 py-1 rounded-md">{{ currency }}</span>
  </section>

  <div class="px-5 pt-4 pb-2 text-[10px] font-bold text-ink-3 tracking-wider">LANGUAGE</div>
  <section class="bg-white border-y border-line/50">
    <button
      v-for="(l, i) in languages"
      :key="l"
      type="button"
      :class="['w-full flex items-center justify-between px-5 py-3.5 text-left hover:bg-warm/40 transition-colors', i > 0 && 'border-t border-line/50']"
      @click="pickLanguage(l)"
    >
      <span class="text-sm font-semibold text-ink-1">{{ l }}</span>
      <svg v-if="language === l" viewBox="0 0 24 24" class="w-4 h-4 stroke-teal fill-none" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
        <polyline points="20 6 9 17 4 12" />
      </svg>
    </button>
  </section>
  <div class="h-6" />
</template>
