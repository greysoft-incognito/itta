<script setup lang="ts">
import { onMounted, ref } from 'vue';
import BackButton from '@/components/layout/BackButton.vue';
import { preferencesApi } from '@/services/api/preferences';
import { useUiStore } from '@/stores/ui';
import { toastUserError } from '@/utils/user-error';

const ui = useUiStore();

const country = ref('Nigeria');
const currency = ref('NGN');
const saving = ref(false);

const countries = ['Nigeria', 'Ghana', 'Kenya', 'South Africa', 'United Kingdom'];
// Language selection is not available yet — shown greyed out.
const languages = ['English', 'Yorùbá', 'Hausa', 'Igbo', 'Pidgin'];

onMounted(async () => {
  try {
    const prefs = await preferencesApi.get();
    country.value = prefs.region.country;
    currency.value = prefs.region.currency;
  } catch {
    /* keep defaults if preferences can't be loaded */
  }
});

async function pickCountry(c: string) {
  if (saving.value || c === country.value) return;
  const previous = country.value;
  country.value = c;
  saving.value = true;
  try {
    await preferencesApi.update({ country: c });
    ui.toast(`Region set to ${c}`, 'success');
  } catch (e) {
    country.value = previous;
    toastUserError(ui, e, 'Could not update region');
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <section
    class="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-cui-line px-5 pt-3.5 pb-3 flex items-center justify-between"
  >
    <BackButton fallback="/settings" />
    <h1 class="text-base font-bold text-cui-ink">Region &amp; currency</h1>
    <span class="w-9 h-9" />
  </section>

  <div class="px-5 pt-4 pb-2 text-[10px] font-bold text-cui-mute tracking-wider">COUNTRY</div>
  <section class="bg-white border-y border-cui-line">
    <button
      v-for="(c, i) in countries"
      :key="c"
      type="button"
      :class="[
        'w-full flex items-center justify-between px-5 py-3.5 text-left hover:bg-cui-panel transition-colors',
        i > 0 && 'border-t border-cui-line',
      ]"
      @click="pickCountry(c)"
    >
      <span class="text-sm font-semibold text-cui-ink">{{ c }}</span>
      <svg
        v-if="country === c"
        viewBox="0 0 24 24"
        class="w-4 h-4 stroke-cui-ok fill-none"
        stroke-width="3"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <polyline points="20 6 9 17 4 12" />
      </svg>
    </button>
  </section>

  <div class="px-5 pt-4 pb-2 text-[10px] font-bold text-cui-mute tracking-wider">CURRENCY</div>
  <section class="bg-white border-y border-cui-line px-5 py-3.5 flex items-center justify-between">
    <span class="text-sm font-semibold text-cui-ink">Nigerian Naira (₦)</span>
    <span class="text-[10px] font-bold text-cui-mute bg-cui-panel px-2 py-1 rounded-md">{{
      currency
    }}</span>
  </section>

  <div
    class="px-5 pt-4 pb-2 text-[10px] font-bold text-cui-mute tracking-wider flex items-center justify-between"
  >
    <span>LANGUAGE</span>
    <span
      class="text-[9px] font-bold text-cui-mute bg-cui-panel px-2 py-0.5 rounded-md normal-case tracking-normal"
      >Coming soon</span
    >
  </div>
  <section class="bg-white border-y border-cui-line opacity-50">
    <div
      v-for="(l, i) in languages"
      :key="l"
      :class="[
        'w-full flex items-center justify-between px-5 py-3.5 text-left cursor-not-allowed',
        i > 0 && 'border-t border-cui-line',
      ]"
    >
      <span class="text-sm font-semibold text-cui-ink">{{ l }}</span>
      <svg
        v-if="l === 'English'"
        viewBox="0 0 24 24"
        class="w-4 h-4 stroke-cui-ok fill-none"
        stroke-width="3"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <polyline points="20 6 9 17 4 12" />
      </svg>
    </div>
  </section>
  <div class="h-6" />
</template>
