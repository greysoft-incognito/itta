<script setup lang="ts">
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import TailorTopBar from '@/components/tailor/TailorTopBar.vue';
import TailorOptionCard from '@/components/tailor/TailorOptionCard.vue';
import PhotoUploader from '@/components/ui/PhotoUploader.vue';
import { useRequest } from '@/services/alova';
import { catalogsApi, CATALOG_PHOTO_LIMIT } from '@/services/api/catalogs';
import { useUiStore } from '@/stores/ui';
import { useGamificationTracker } from '@/composables/useGamificationTracker';

const router = useRouter();
const ui = useUiStore();
const { track } = useGamificationTracker();

const name = ref('');
const visibility = ref<'public' | 'premium'>('public');
const cover = ref<string[]>([]);
const coverRefs = ref<{ id?: string; url: string }[]>([]);

// Catalog creation is tailor-gated server-side; the owner is derived from the
// session. `cover` (the thumbnail uploader) feeds `previewSwatches`.
const { loading, send, onSuccess, onError } = useRequest(
  () =>
    catalogsApi.create({
      name: name.value.trim(),
      visibility: visibility.value,
      previewSwatches: coverRefs.value.map((r) => r.id).filter((id): id is string => Boolean(id)),
    }),
  { immediate: false },
);

onSuccess(({ data: created }) => {
  track('catalog-created', {
    forRole: 'tailor',
    key: `cat-${created.id}`,
  });
  ui.toast('Catalog created', 'success');
  void router.replace('/tailor/listings');
});

onError(() => ui.toast('Could not create catalog', 'error'));

function save() {
  if (!name.value.trim() || loading.value) return;
  void send();
}
</script>

<template>
  <TailorTopBar title="New catalog" to="/tailor/listings" />

  <!-- ═══ Form, DS §3.9 form-page pattern ═══ -->
  <section class="px-5 py-6 space-y-6 pb-8">
    <label class="block">
      <span class="block text-xs leading-4 font-medium text-tui-body mb-2">Catalog name</span>
      <span class="tui-input">
        <input v-model="name" type="text" placeholder="e.g. Royal agbada collection" />
      </span>
    </label>

    <div>
      <span class="block text-xs leading-4 font-medium text-tui-body mb-2">Visibility</span>
      <div class="space-y-2">
        <TailorOptionCard :selected="visibility === 'public'" @select="visibility = 'public'">
          <template #title>Public</template>
          <template #sub>Anyone can browse and request these designs.</template>
        </TailorOptionCard>
        <TailorOptionCard :selected="visibility === 'premium'" @select="visibility = 'premium'">
          <template #title>
            Premium <span class="tui-chip tui-chip-accent ml-1 align-middle">Premium</span>
          </template>
          <template #sub>
            Only Premium clients see full designs. Non-subscribers see blurred previews.
          </template>
        </TailorOptionCard>
      </div>
    </div>

    <PhotoUploader
      v-model="cover"
      tone="tui"
      :max="CATALOG_PHOTO_LIMIT"
      kind="design"
      label="Cover & previews"
      :hint="`Up to ${CATALOG_PHOTO_LIMIT} photos. The first is the cover, the next four show beside it on the catalog card, and all of them show when the catalog is opened.`"
      @update:refs="(refs) => (coverRefs = refs)"
    />
  </section>

  <!-- ═══ Pinned create bar ═══ -->
  <div class="tui-action-bar">
    <button
      type="button"
      class="tui-btn tui-btn-primary tui-btn-lg w-full"
      :disabled="!name.trim() || loading"
      @click="save"
    >
      <span v-if="loading" class="tui-spin" />
      <template v-else>Create catalog</template>
    </button>
  </div>
</template>
