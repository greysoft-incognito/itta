<script setup lang="ts">
import { ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useRequest } from '@/services/alova';
import TopBar from '@/components/layout/TopBar.vue';
import BottomActionBar from '@/components/layout/BottomActionBar.vue';
import NotFoundState from '@/components/ui/NotFoundState.vue';
import DetailPageSkeleton from '@/components/skeletons/DetailPageSkeleton.vue';
import AppBadge from '@/components/ui/AppBadge.vue';
import AppInput from '@/components/ui/AppInput.vue';
import OptionCard from '@/components/ui/OptionCard.vue';
import PhotoUploader from '@/components/ui/PhotoUploader.vue';
import { catalogsApi } from '@/services/api/catalogs';
import { useUiStore } from '@/stores/ui';
import type { MediaRef } from '@/types/domain';

const route = useRoute();
const router = useRouter();
const ui = useUiStore();

const id = route.params.id as string;

const name = ref('');
const visibility = ref<'public' | 'premium'>('public');
const cover = ref<string[]>([]);
const coverRefs = ref<{ id?: string; url: string }[]>([]);
const initialCover = ref<MediaRef[]>([]);

const { data: res, loading } = useRequest(() => catalogsApi.detail(id), { immediate: true });
watch(res, (r) => {
  if (!r?.catalog) return;
  name.value = r.catalog.name;
  visibility.value = r.catalog.visibility === 'premium' ? 'premium' : 'public';
  initialCover.value = r.catalog.previewMedia ?? [];
  cover.value = initialCover.value.map((m) => m.url);
});

const {
  send: save,
  loading: saving,
  onSuccess,
  onError,
} = useRequest(
  () =>
    catalogsApi.update(id, {
      name: name.value.trim(),
      visibility: visibility.value,
      previewSwatches: coverRefs.value.map((r) => r.id).filter((x): x is string => Boolean(x)),
    }),
  { immediate: false },
);
onSuccess(async () => {
  ui.toast('Catalog updated', 'success');
  await router.replace('/tailor/listings');
});
onError(({ error }) => ui.toast((error as Error)?.message || 'Could not update catalog', 'error'));

function submit() {
  if (!name.value.trim() || saving.value) return;
  void save();
}
</script>

<template>
  <DetailPageSkeleton v-if="loading" />

  <template v-else-if="res?.catalog">
    <TopBar title="Edit catalog" back-fallback="/tailor/listings" />
    <section class="px-5 py-5 grid gap-5 bg-white">
      <PhotoUploader
        v-model="cover"
        :initial-refs="initialCover"
        :max="4"
        kind="design"
        label="Cover & previews"
        hint="First image is the cover; the rest preview the catalog on its card."
        @update:refs="(refs) => (coverRefs = refs)"
      />

      <AppInput v-model="name" label="Catalog name" placeholder="e.g. Royal Collection" />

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
    </section>

    <BottomActionBar
      label="Save changes"
      variant="primary"
      :disabled="!name.trim()"
      :loading="saving"
      @click="submit"
    />
  </template>

  <NotFoundState
    v-else
    icon="collection"
    title="Catalog not found"
    body="It may have been removed, or the link is old."
    :primary="{ label: 'Back to listings', to: '/tailor/listings' }"
  />
</template>
