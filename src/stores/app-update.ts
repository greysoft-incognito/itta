import { defineStore } from 'pinia';
import { ref } from 'vue';
import { AppUpdateService, type UpdatePrompt } from '@/services/app-update';

export const useAppUpdateStore = defineStore('app-update', () => {
  const prompt = ref<UpdatePrompt | null>(null);
  const busy = ref(false);
  const service = new AppUpdateService((next) => {
    prompt.value = next;
  });

  function start() {
    service.start();
  }

  function later() {
    if (prompt.value?.kind === 'store') service.snooze(prompt.value.version);
    prompt.value = null;
  }

  async function accept() {
    if (!prompt.value || busy.value) return;

    busy.value = true;

    try {
      if (prompt.value.kind === 'restart') await service.completeFlexibleUpdate();
      else await service.openStore();

      prompt.value = null;
    } catch (err) {
      console.warn('[itta:app-update]', err);
    } finally {
      busy.value = false;
    }
  }

  return { prompt, busy, start, later, accept };
});
