<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useRequest } from '@/services/alova';
import TopBar from '@/components/layout/TopBar.vue';
import BottomActionBar from '@/components/layout/BottomActionBar.vue';
import DetailPageSkeleton from '@/components/skeletons/DetailPageSkeleton.vue';
import AppInput from '@/components/ui/AppInput.vue';
import PhotoUploader from '@/components/ui/PhotoUploader.vue';
import TargetGenderPicker from '@/components/ui/TargetGenderPicker.vue';
import { catalogsApi } from '@/services/api/catalogs';
import { designsApi } from '@/services/api/designs';
import { useAuthStore } from '@/stores/auth';
import { useUiStore } from '@/stores/ui';
import { defaultTargetGender } from '@/utils/content-pref';
import type { MediaRef, TargetGender } from '@/types/domain';

const route = useRoute();
const router = useRouter();
const ui = useUiStore();
const auth = useAuthStore();

const id = route.params.id as string;

const title = ref('');
const price = ref('');
const catalogId = ref('');
const photos = ref<string[]>([]);
const photoRefs = ref<{ id?: string; url: string }[]>([]);
const initialPhotos = ref<MediaRef[]>([]);
const targetGender = ref<TargetGender>(defaultTargetGender(auth.user?.gender));

const { data: design, loading } = useRequest(() => designsApi.detail(id), { immediate: true });
watch(design, (d) => {
  if (!d) return;
  title.value = d.title;
  price.value = String(d.price ?? '');
  catalogId.value = d.catalogId ?? '';
  initialPhotos.value = d.imageMedia ?? [];
  photos.value = initialPhotos.value.map((m) => m.url);
  targetGender.value = d.targetGender ?? defaultTargetGender(auth.user?.gender);
});

const { data: catalogsRes } = useRequest(
  () => catalogsApi.list({ creatorId: auth.authUser?.id ?? '', perPage: 50 }),
  { immediate: !!auth.authUser },
);
const catalogs = computed(() => catalogsRes.value?.data ?? []);

const {
  send: save,
  loading: saving,
  onSuccess,
  onError,
} = useRequest(
  () =>
    designsApi.update(id, {
      title: title.value.trim(),
      price: Number(price.value) || 0,
      catalogId: catalogId.value || undefined,
      images: photoRefs.value.map((r) => r.id).filter((x): x is string => Boolean(x)),
      targetGender: targetGender.value,
    }),
  { immediate: false },
);
onSuccess(async () => {
  ui.toast('Design updated', 'success');
  await router.replace('/creator/listings');
});
onError(({ error }) => ui.toast((error as Error)?.message || 'Could not update design', 'error'));

function submit() {
  if (!title.value.trim() || saving.value) return;
  void save();
}
</script>

<template>
  <TopBar title="Edit design" back-fallback="/creator/listings" />

  <DetailPageSkeleton v-if="loading" />

  <template v-else-if="design">
    <section class="px-5 py-5 grid gap-5 bg-white">
      <PhotoUploader
        v-model="photos"
        :initial-refs="initialPhotos"
        :max="6"
        kind="design"
        label="Photos"
        hint="First photo is the cover. Up to 6 portrait photos."
        @update:refs="(refs) => (photoRefs = refs)"
      />

      <AppInput v-model="title" label="Design name" placeholder="e.g. Embroidered agbada in navy" />
      <AppInput
        v-model="price"
        type="text"
        inputmode="numeric"
        label="Price (NGN)"
        placeholder="45000"
      />

      <div>
        <div class="text-xs font-bold text-ink-2 mb-2">Catalog</div>
        <div class="grid gap-2">
          <button
            v-for="c in catalogs"
            :key="c.id"
            type="button"
            :class="[
              'flex items-center justify-between px-4 py-3 rounded-card border text-left transition-colors',
              catalogId === c.id
                ? 'border-navy-1 bg-navy-1/[0.03]'
                : 'border-line/50 hover:bg-warm/40',
            ]"
            @click="catalogId = c.id"
          >
            <div>
              <div class="text-sm font-bold text-ink-1">{{ c.name }}</div>
              <div class="text-[11px] text-ink-3">
                {{ c.designCount }} designs · {{ c.visibility }}
              </div>
            </div>
            <span v-if="catalogId === c.id" class="text-teal">✓</span>
          </button>
        </div>
      </div>

      <TargetGenderPicker v-model="targetGender" label="Audience" />
    </section>

    <BottomActionBar
      label="Save changes"
      variant="primary"
      :disabled="!title.trim()"
      :loading="saving"
      @click="submit"
    />
  </template>

  <main v-else class="min-h-[40vh] grid place-items-center text-ink-3 text-sm">
    Design not found.
  </main>
</template>
