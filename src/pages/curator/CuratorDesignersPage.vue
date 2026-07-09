<script setup lang="ts">
// Designer registry: search the dropdown the submit form draws from, add
// new entries inline. Designers are attribution metadata only (not Itta
// platform users) — see types/domain.ts FashionDesigner.
defineOptions({ name: 'CuratorDesignersPage' });
import { computed, ref, watch } from 'vue';
import { invalidateCache } from 'alova';
import { useRequest } from '@/services/alova';
import TopBar from '@/components/layout/TopBar.vue';
import AppInput from '@/components/ui/AppInput.vue';
import AppButton from '@/components/ui/AppButton.vue';
import AppBottomSheet from '@/components/ui/AppBottomSheet.vue';
import AppSkeleton from '@/components/ui/AppSkeleton.vue';
import { designersApi } from '@/services/api/curator';
import { useUiStore } from '@/stores/ui';
import type { FashionDesigner } from '@/types/domain';
import { toastUserError } from '@/utils/user-error';

const ui = useUiStore();

const search = ref('');
const {
  data: res,
  loading,
  send: refresh,
} = useRequest(() => designersApi.list({ search: search.value || undefined, perPage: 50 }), {
  immediate: true,
});
const designers = computed<FashionDesigner[]>(() => res.value?.data ?? []);

let searchTimer: ReturnType<typeof setTimeout> | null = null;
watch(search, () => {
  if (searchTimer) clearTimeout(searchTimer);
  searchTimer = setTimeout(() => void refresh(), 220);
});

// New designer sheet
const showSheet = ref(false);
const draftName = ref('');
const draftOrigin = ref('');
const draftBio = ref('');
const saving = ref(false);

const canSave = computed(() => draftName.value.trim().length > 1);

function openSheet() {
  draftName.value = search.value.trim();
  draftOrigin.value = '';
  draftBio.value = '';
  showSheet.value = true;
}

async function save() {
  if (!canSave.value || saving.value) return;
  saving.value = true;
  try {
    await designersApi.create({
      name: draftName.value.trim(),
      origin: draftOrigin.value.trim() || undefined,
      bio: draftBio.value.trim() || undefined,
    });
    ui.toast('Designer added', 'success');
    showSheet.value = false;
    // Drop the cached list (the method bound to the use hook) then re-send, so
    // the new entry shows instead of the stale cached page.
    await invalidateCache(designersApi.list({ search: search.value || undefined, perPage: 50 }));
    await refresh();
  } catch (err) {
    toastUserError(ui, err, 'Could not save');
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <TopBar title="Designers" :show-back="false">
    <template #action>
      <button
        type="button"
        class="text-xs font-bold bg-gold text-navy-1 px-3 py-1.5 rounded-lg hover:bg-gold/90 transition-colors"
        @click="openSheet"
      >
        + New
      </button>
    </template>
  </TopBar>

  <section class="px-5 py-4 bg-white">
    <AppInput v-model="search" label="" placeholder="Search designers…" />
  </section>

  <div v-if="loading && !designers.length" class="px-5 grid gap-2 bg-white">
    <article
      v-for="i in 5"
      :key="`sk-${i}`"
      class="flex items-center gap-3 py-3 border-b border-line/50 last:border-b-0"
    >
      <AppSkeleton w="w-10" h="h-10" rounded="full" />
      <div class="flex-1">
        <AppSkeleton w="w-1/2" h="h-3.5" />
        <AppSkeleton w="w-1/3" h="h-3" class="mt-1.5" />
      </div>
    </article>
  </div>

  <div v-else-if="!designers.length" class="text-center py-10 px-5">
    <p class="text-sm text-ink-3">No designers yet.</p>
    <AppButton variant="primary" class="mt-4 inline-flex" @click="openSheet">
      + Add the first designer
    </AppButton>
  </div>

  <div v-else class="bg-white border-y border-line/50">
    <article
      v-for="d in designers"
      :key="d.id"
      class="px-5 py-3 border-t border-line/50 first:border-t-0"
    >
      <div class="text-sm font-bold text-ink-1">{{ d.name }}</div>
      <div v-if="d.origin" class="text-[11px] text-ink-3 mt-0.5">{{ d.origin }}</div>
      <p v-if="d.bio" class="text-[12px] text-ink-2 mt-1 leading-relaxed">{{ d.bio }}</p>
    </article>
  </div>

  <!-- Add designer sheet -->
  <AppBottomSheet
    v-model="showSheet"
    title="Add designer"
    sub="Attribution only — not an Itta user."
  >
    <div class="grid gap-3">
      <AppInput v-model="draftName" label="Name" placeholder="e.g. Aso-Oke Atelier" />
      <AppInput v-model="draftOrigin" label="Origin (optional)" placeholder="Lagos, Nigeria" />
      <div>
        <label class="block text-[12px] font-bold text-ink-2 mb-1.5">Bio (optional)</label>
        <textarea
          v-model="draftBio"
          rows="3"
          placeholder="Short note shown on the public design page."
          class="w-full bg-white border border-line rounded-card px-3.5 py-2.5 text-sm text-ink-1 placeholder:text-ink-3 focus:border-gold focus:outline-none focus:ring-[3px] focus:ring-gold/20 resize-none"
        />
      </div>
    </div>
    <AppButton variant="primary" class="mt-4" :disabled="!canSave" :loading="saving" @click="save">
      Save designer
    </AppButton>
  </AppBottomSheet>
</template>
