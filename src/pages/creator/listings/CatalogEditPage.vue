<script setup lang="ts">
import { ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useRequest } from '@/services/alova';
import TopBar from '@/components/layout/TopBar.vue';
import BottomActionBar from '@/components/layout/BottomActionBar.vue';
import DetailPageSkeleton from '@/components/skeletons/DetailPageSkeleton.vue';
import AppInput from '@/components/ui/AppInput.vue';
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
  await router.replace('/creator/listings');
});
onError(({ error }) => ui.toast((error as Error)?.message || 'Could not update catalog', 'error'));

function submit() {
  if (!name.value.trim() || saving.value) return;
  void save();
}
</script>

<template>
  <TopBar title="Edit catalog" back-fallback="/creator/listings" />

  <DetailPageSkeleton v-if="loading" />

  <template v-else-if="res?.catalog">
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
          <button
            type="button"
            :class="[
              'flex items-center justify-between px-4 py-3 rounded-card border text-left transition-colors',
              visibility === 'public'
                ? 'border-navy-1 bg-navy-1/[0.03]'
                : 'border-line/50 hover:bg-warm/40',
            ]"
            @click="visibility = 'public'"
          >
            <div>
              <div class="text-sm font-bold text-ink-1">Public</div>
              <div class="text-[12px] text-ink-3">Anyone can see the designs</div>
            </div>
            <span v-if="visibility === 'public'" class="text-teal">✓</span>
          </button>
          <button
            type="button"
            :class="[
              'flex items-center justify-between px-4 py-3 rounded-card border text-left transition-colors',
              visibility === 'premium'
                ? 'border-navy-1 bg-navy-1/[0.03]'
                : 'border-line/50 hover:bg-warm/40',
            ]"
            @click="visibility = 'premium'"
          >
            <div>
              <div class="text-sm font-bold text-ink-1">Premium</div>
              <div class="text-[12px] text-ink-3">Only Itta Plus subscribers see full designs</div>
            </div>
            <span v-if="visibility === 'premium'" class="text-teal">✓</span>
          </button>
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

  <main v-else class="min-h-[40vh] grid place-items-center text-ink-3 text-sm">
    Catalog not found.
  </main>
</template>
