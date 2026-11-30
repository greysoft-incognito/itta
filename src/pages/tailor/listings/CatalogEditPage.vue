<script setup lang="ts">
import { ref, watch } from 'vue';
import { RouterLink, useRoute, useRouter } from 'vue-router';
import { useRequest } from '@/services/alova';
import TailorTopBar from '@/components/tailor/TailorTopBar.vue';
import TailorOptionCard from '@/components/tailor/TailorOptionCard.vue';
import TIcon from '@/components/tailor/icons/TIcon.vue';
import PhotoUploader from '@/components/ui/PhotoUploader.vue';
import { catalogsApi, CATALOG_PHOTO_LIMIT } from '@/services/api/catalogs';
import { useUiStore } from '@/stores/ui';
import type { MediaRef } from '@/types/domain';
import { toastUserError } from '@/utils/user-error';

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
onError(({ error }) =>
  toastUserError(ui, error, 'Could not update the catalog.', 'catalog:update'),
);

function submit() {
  if (!name.value.trim() || saving.value) return;
  void save();
}
</script>

<template>
  <!-- ═══ Loading, form-shaped skeleton ═══ -->
  <template v-if="loading">
    <TailorTopBar title="Edit catalog" to="/tailor/listings" />
    <div class="px-5 py-6 space-y-6">
      <div class="flex gap-3">
        <div v-for="i in 3" :key="i" class="tui-skeleton w-20 h-20 rounded-xl" />
      </div>
      <div>
        <div class="tui-skeleton h-3 w-24" />
        <div class="tui-skeleton h-12 w-full mt-2 rounded-xl" />
      </div>
      <div>
        <div class="tui-skeleton h-3 w-24" />
        <div class="tui-skeleton h-16 w-full mt-2 rounded-2xl" />
        <div class="tui-skeleton h-16 w-full mt-2 rounded-2xl" />
      </div>
    </div>
  </template>

  <template v-else-if="res?.catalog">
    <TailorTopBar title="Edit catalog" to="/tailor/listings" />

    <section class="px-5 py-6 space-y-6 pb-8">
      <PhotoUploader
        v-model="cover"
        tone="tui"
        :initial-refs="initialCover"
        :max="CATALOG_PHOTO_LIMIT"
        kind="design"
        label="Cover & previews"
        :hint="`Up to ${CATALOG_PHOTO_LIMIT} photos. The first is the cover, the next four show beside it on the catalog card, and all of them show when the catalog is opened.`"
        @update:refs="(refs) => (coverRefs = refs)"
      />

      <label class="block">
        <span class="block text-xs leading-4 font-medium text-tui-body mb-2">Catalog name</span>
        <span class="tui-input">
          <input v-model="name" type="text" placeholder="e.g. Royal Collection" />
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
    </section>

    <!-- ═══ Pinned save bar ═══ -->
    <div class="tui-action-bar">
      <button
        type="button"
        class="tui-btn tui-btn-primary tui-btn-lg w-full"
        :disabled="!name.trim() || saving"
        @click="submit"
      >
        <span v-if="saving" class="tui-spin" />
        <template v-else>Save changes</template>
      </button>
    </div>
  </template>

  <!-- ═══ Not found ═══ -->
  <template v-else>
    <TailorTopBar title="Edit catalog" to="/tailor/listings" />
    <div class="flex flex-col items-center text-center px-5 py-16">
      <div class="w-16 h-16 rounded-[20px] bg-tui-panel grid place-items-center text-tui-mute">
        <TIcon name="grid" :size="28" />
      </div>
      <h2 class="tui-h2 mt-4">Catalog not found</h2>
      <p class="tui-body mt-1 max-w-[280px]">It may have been removed, or the link is old.</p>
      <RouterLink to="/tailor/listings" class="tui-btn tui-btn-secondary tui-btn-md mt-4">
        Back to listings
      </RouterLink>
    </div>
  </template>
</template>
