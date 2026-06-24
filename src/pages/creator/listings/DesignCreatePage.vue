<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useRouter, RouterLink } from 'vue-router';
import { useRequest, useForm } from 'alova/client';
import TopBar from '@/components/layout/TopBar.vue';
import BottomActionBar from '@/components/layout/BottomActionBar.vue';
import AppInput from '@/components/ui/AppInput.vue';
import AppButton from '@/components/ui/AppButton.vue';
import PhotoUploader from '@/components/ui/PhotoUploader.vue';
import TargetGenderPicker from '@/components/ui/TargetGenderPicker.vue';
import { catalogsApi } from '@/services/api/catalogs';
import { designsApi } from '@/services/api/designs';
import { useAuthStore } from '@/stores/auth';
import { useUiStore } from '@/stores/ui';
import { defaultTargetGender } from '@/utils/content-pref';
import type { TargetGender } from '@/types/domain';

const router = useRouter();
const ui = useUiStore();
const auth = useAuthStore();

const title = ref('');
const price = ref('');
const catalogId = ref('');
const photos = ref<string[]>([]);
const photoRefs = ref<{ id?: string; url: string }[]>([]);
const targetGender = ref<TargetGender>(defaultTargetGender(auth.user?.gender));

// The signed-in creator's own catalogs. /catalogs filters `creatorId` by the
// owning USER id, so use the auth user id (not the profile id).
const { data: catalogsRes } = useRequest(
  () => catalogsApi.list({ creatorId: auth.authUser?.id ?? '', perPage: 50 }),
  { immediate: !!auth.authUser },
);

const catalogs = computed(() => catalogsRes.value?.data ?? []);

// Default the catalog selection to the first one once catalogs arrive.
watch(catalogs, (list) => {
  if (!catalogId.value && list.length) catalogId.value = list[0]!.id;
});

const selectedCatalog = computed(() => catalogs.value.find((c) => c.id === catalogId.value));
const isPremium = computed(() => selectedCatalog.value?.visibility === 'premium');

// Publishing the design via the Alova form hook. Media are plain URL strings
// from PhotoUploader (no file upload), so this rides the default fetch instance.
const {
  send: save,
  loading: saving,
  onSuccess,
  onError,
} = useForm(
  () =>
    designsApi.create({
      title: title.value.trim(),
      catalogId: catalogId.value,
      price: Number(price.value) || 0,
      isPremium: isPremium.value,
      images: photoRefs.value.map((r) => r.id).filter((id): id is string => Boolean(id)),
      imageUrl: photos.value[0],
      targetGender: targetGender.value,
    }),
  {
    immediate: false,
    middleware(_, next) {
      // Pre-flight guard: need a name and a catalog before we hit the API.
      if (!title.value.trim() || !catalogId.value || saving.value) return;
      return next();
    },
  },
);

onSuccess(async () => {
  ui.toast('Design published', 'success');
  await router.replace('/creator/listings');
});

onError(({ error }) => {
  // Surfaces 422 ValidationException message (and any other request error).
  ui.toast((error as Error)?.message || 'Could not publish design', 'error');
});
</script>

<template>
  <TopBar title="New design" back-fallback="/creator/listings" />

  <section class="px-5 py-5 grid gap-5 bg-white">
    <PhotoUploader
      v-model="photos"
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
      <div v-if="!catalogs.length" class="text-sm text-ink-3 bg-warm rounded-card p-4">
        You have no catalogs yet.
        <RouterLink to="/creator/listings/catalogs/new" class="text-navy-1 font-bold"
          >Create one first →</RouterLink
        >
      </div>
      <div v-else class="grid gap-2">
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
    label="Publish design"
    variant="primary"
    :disabled="!title.trim() || !catalogId"
    :loading="saving"
    @click="save"
  />
</template>
