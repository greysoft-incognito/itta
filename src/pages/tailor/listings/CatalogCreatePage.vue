<script setup lang="ts">
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import TopBar from '@/components/layout/TopBar.vue';
import BottomActionBar from '@/components/layout/BottomActionBar.vue';
import AppBadge from '@/components/ui/AppBadge.vue';
import AppInput from '@/components/ui/AppInput.vue';
import OptionCard from '@/components/ui/OptionCard.vue';
import PhotoUploader from '@/components/ui/PhotoUploader.vue';
import { useRequest } from '@/services/alova';
import { catalogsApi } from '@/services/api/catalogs';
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
  <TopBar title="New catalog" back-fallback="/tailor/listings" />

  <section class="px-5 py-5 grid gap-5 bg-white">
    <AppInput v-model="name" label="Catalog name" placeholder="e.g. Royal agbada collection" />

    <div>
      <div class="text-xs font-bold text-ink-2 mb-2">Visibility</div>
      <div class="grid gap-2">
        <OptionCard :selected="visibility === 'public'" @select="visibility = 'public'">
          <template #title>Public</template>
          <template #sub>Anyone can browse and request these designs.</template>
        </OptionCard>
        <OptionCard :selected="visibility === 'premium'" @select="visibility = 'premium'">
          <template #title>
            Premium
            <AppBadge tone="gold" filled>ITTA PLUS</AppBadge>
          </template>
          <template #sub>
            Only Itta Plus subscribers see full designs. Non-subscribers see blurred previews.
          </template>
        </OptionCard>
      </div>
    </div>

    <PhotoUploader
      v-model="cover"
      :max="4"
      kind="design"
      label="Cover & previews"
      hint="First image is the cover; the rest preview the catalog on its card."
      @update:refs="(refs) => (coverRefs = refs)"
    />
  </section>

  <BottomActionBar
    label="Create catalog"
    variant="primary"
    :disabled="!name.trim()"
    :loading="loading"
    @click="save"
  />
</template>
