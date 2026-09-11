<script setup lang="ts">
import { onMounted, ref, watch } from 'vue';
import BackButton from '@/components/layout/BackButton.vue';
import AppToggle from '@/components/ui/AppToggle.vue';
import { preferencesApi, type UpdatePreferencesPayload } from '@/services/api/preferences';
import { blocksApi } from '@/services/api/blocks';
import type { BlockedAccount } from '@/types/domain';
import { useUiStore } from '@/stores/ui';
import { toastUserError } from '@/utils/user-error';

const ui = useUiStore();

const blocked = ref<BlockedAccount[]>([]);
async function loadBlocked() {
  try {
    const res = await blocksApi.list({ perPage: 100 });
    blocked.value = res.data;
  } catch {
    /* leave empty if it can't load */
  }
}

async function unblock(account: BlockedAccount) {
  try {
    if (account.providerId) await blocksApi.unblockTailor(account.providerId);
    else await blocksApi.unblockClient(account.userId);
    blocked.value = blocked.value.filter((b) => b.id !== account.id);
    ui.toast(`Unblocked ${account.name}`, 'success');
  } catch (e) {
    toastUserError(ui, e, 'Could not unblock');
  }
}

const visibility = ref<'public' | 'followers'>('public');
const showMeasurements = ref(false);
const allowMessages = ref(true);
const loaded = ref(false);

onMounted(async () => {
  try {
    const prefs = await preferencesApi.get();
    visibility.value = prefs.privacy.visibility;
    showMeasurements.value = prefs.privacy.showMeasurements;
    allowMessages.value = prefs.privacy.allowMessages;
  } catch {
    /* keep defaults */
  } finally {
    loaded.value = true;
  }
  void loadBlocked();
});

async function persist(payload: UpdatePreferencesPayload) {
  try {
    await preferencesApi.update(payload);
    ui.toast('Privacy updated', 'success');
  } catch (e) {
    toastUserError(ui, e, 'Could not update privacy');
  }
}

function setVisibility(value: 'public' | 'followers') {
  if (value === visibility.value) return;
  visibility.value = value;
  void persist({ visibility: value });
}

// Persist toggle changes (but not the initial load-set).
watch(showMeasurements, (v) => loaded.value && void persist({ showMeasurements: v }));
watch(allowMessages, (v) => loaded.value && void persist({ allowMessages: v }));

function exportData() {
  ui.toast("Data export requested, we'll email you a link", 'info');
}
</script>

<template>
  <section
    class="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-cui-line px-5 pt-3.5 pb-3 flex items-center justify-between"
  >
    <BackButton fallback="/settings" />
    <h1 class="text-base font-bold text-cui-ink">Privacy &amp; data</h1>
    <span class="w-9 h-9" />
  </section>

  <div class="px-5 pt-4 pb-2 text-[10px] font-bold text-cui-mute tracking-wider">
    PROFILE VISIBILITY
  </div>
  <section class="bg-white border-y border-cui-line">
    <button
      type="button"
      class="w-full flex items-center justify-between px-5 py-3.5 text-left hover:bg-cui-panel transition-colors"
      @click="setVisibility('public')"
    >
      <div>
        <div class="text-sm font-semibold text-cui-ink">Public</div>
        <div class="text-[12px] text-cui-mute">Anyone on Itta can find you</div>
      </div>
      <svg
        v-if="visibility === 'public'"
        viewBox="0 0 24 24"
        class="w-4 h-4 stroke-cui-ok fill-none"
        stroke-width="3"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <polyline points="20 6 9 17 4 12" />
      </svg>
    </button>
    <button
      type="button"
      class="w-full flex items-center justify-between px-5 py-3.5 text-left border-t border-cui-line hover:bg-cui-panel transition-colors"
      @click="setVisibility('followers')"
    >
      <div>
        <div class="text-sm font-semibold text-cui-ink">Followers only</div>
        <div class="text-[12px] text-cui-mute">Only people you approve see your activity</div>
      </div>
      <svg
        v-if="visibility === 'followers'"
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

  <section class="mt-4 bg-white border-b border-cui-line">
    <div class="flex items-center justify-between px-5 py-4 border-t border-cui-line">
      <div class="pr-4">
        <div class="text-sm font-bold text-cui-ink">Show measurements on requests</div>
        <div class="text-[12px] text-cui-mute mt-0.5">Only the booked tailor ever sees these</div>
      </div>
      <AppToggle v-model="showMeasurements" />
    </div>
    <div class="flex items-center justify-between px-5 py-4 border-t border-cui-line">
      <div class="pr-4">
        <div class="text-sm font-bold text-cui-ink">Allow direct messages</div>
        <div class="text-[12px] text-cui-mute mt-0.5">From tailors you haven't booked yet</div>
      </div>
      <AppToggle v-model="allowMessages" />
    </div>
  </section>

  <div class="px-5 pt-4 pb-2 text-[10px] font-bold text-cui-mute tracking-wider">YOUR DATA</div>
  <button
    type="button"
    class="w-full bg-white border-y border-cui-line px-5 py-3.5 flex items-center justify-between text-left hover:bg-cui-panel transition-colors"
    @click="exportData"
  >
    <div>
      <div class="text-sm font-semibold text-cui-ink">Request data export</div>
      <div class="text-[12px] text-cui-mute">A copy of everything Itta has about you</div>
    </div>
    <span class="text-lg text-cui-mute">›</span>
  </button>

  <div class="px-5 pt-4 pb-2 text-[10px] font-bold text-cui-mute tracking-wider">
    BLOCKED ACCOUNTS
  </div>
  <section class="bg-white border-y border-cui-line">
    <div v-if="!blocked.length" class="px-5 py-3.5 text-[13px] text-cui-mute">
      You haven't blocked anyone.
    </div>
    <div
      v-for="(b, i) in blocked"
      :key="b.id"
      :class="[
        'flex items-center justify-between px-5 py-3.5',
        i > 0 && 'border-t border-cui-line',
      ]"
    >
      <span class="pr-3 text-sm font-semibold truncate text-cui-ink">{{ b.name }}</span>
      <button
        type="button"
        class="text-xs font-bold text-cui-ok shrink-0 tap-press"
        @click="unblock(b)"
      >
        Unblock
      </button>
    </div>
  </section>
  <div class="h-6" />
</template>
