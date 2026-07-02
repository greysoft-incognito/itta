<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useRequest } from '@/services/alova';
import TopBar from '@/components/layout/TopBar.vue';
import BottomActionBar from '@/components/layout/BottomActionBar.vue';
import NotFoundState from '@/components/ui/NotFoundState.vue';
import DetailPageSkeleton from '@/components/skeletons/DetailPageSkeleton.vue';
import AppInput from '@/components/ui/AppInput.vue';
import OptionCard from '@/components/ui/OptionCard.vue';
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
  () => catalogsApi.list({ providerId: auth.authUser?.id ?? '', perPage: 50 }),
  { immediate: !!auth.authUser },
);
const catalogs = computed(() => catalogsRes.value?.data ?? []);
const selectedCatalog = computed(() => catalogs.value.find((c) => c.id === catalogId.value));
const isPremium = computed(() => selectedCatalog.value?.visibility === 'premium');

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
  await router.replace('/tailor/listings');
});
onError(({ error }) => ui.toast((error as Error)?.message || 'Could not update design', 'error'));

function submit() {
  if (!title.value.trim() || saving.value) return;
  void save();
}
</script>

<template>
  <DetailPageSkeleton v-if="loading" />

  <template v-else-if="design">
    <TopBar title="Edit design" back-fallback="/tailor/listings" />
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
        :hint="isPremium ? 'Premium catalog, shown as “Itta Plus” to non-subscribers.' : undefined"
      />

      <div>
        <div class="text-xs font-bold text-ink-2 mb-2">Catalog</div>
        <div class="grid gap-2">
          <OptionCard
            v-for="c in catalogs"
            :key="c.id"
            :selected="catalogId === c.id"
            @select="catalogId = c.id"
          >
            <template #title>{{ c.name }}</template>
            <template #sub>
              {{ c.designCount }} design{{ c.designCount === 1 ? '' : 's' }} ·
              {{ c.visibility === 'public' ? 'Public' : 'Premium' }}
            </template>
          </OptionCard>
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

  <NotFoundState
    v-else
    icon="design"
    title="Design not found"
    body="It may have been removed, or the link is old."
    :primary="{ label: 'Back to listings', to: '/tailor/listings' }"
  />
</template>
