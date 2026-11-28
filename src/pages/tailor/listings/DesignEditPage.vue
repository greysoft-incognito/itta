<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { RouterLink, useRoute, useRouter } from 'vue-router';
import { useRequest } from '@/services/alova';
import TailorTopBar from '@/components/tailor/TailorTopBar.vue';
import TailorOptionCard from '@/components/tailor/TailorOptionCard.vue';
import TailorAudiencePicker from '@/components/tailor/TailorAudiencePicker.vue';
import TailorDiasporaPicker from '@/components/tailor/TailorDiasporaPicker.vue';
import TIcon from '@/components/tailor/icons/TIcon.vue';
import PhotoUploader from '@/components/ui/PhotoUploader.vue';
import { catalogsApi } from '@/services/api/catalogs';
import { designsApi } from '@/services/api/designs';
import { useAuthStore } from '@/stores/auth';
import { useUiStore } from '@/stores/ui';
import { defaultTargetGender } from '@/utils/content-pref';
import type { DesignSeason, MediaRef, TargetGender } from '@/types/domain';
import { toastUserError } from '@/utils/user-error';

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
// Diaspora market opt-in (itta-api diaspora support, live since 2026-11-17). Off by default: a tailor has
// to be willing to ship abroad before a design is offered there.
const diaspora = ref(false);
const season = ref<DesignSeason>('all-season');

const { data: design, loading } = useRequest(() => designsApi.detail(id), { immediate: true });
watch(design, (d) => {
  if (!d) return;
  title.value = d.title;
  price.value = String(d.price ?? '');
  catalogId.value = d.catalogId ?? '';
  initialPhotos.value = d.imageMedia ?? [];
  photos.value = initialPhotos.value.map((m) => m.url);
  targetGender.value = d.targetGender ?? defaultTargetGender(auth.user?.gender);
  diaspora.value = d.diaspora === true;
  season.value = d.season ?? 'all-season';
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
      diaspora: diaspora.value,
      season: diaspora.value ? season.value : null,
    }),
  { immediate: false },
);
onSuccess(async ({ data }) => {
  // See DesignCreatePage: don't claim a Diaspora listing the server dropped.
  if (diaspora.value && data?.diaspora !== true) {
    ui.toast('Design updated. Diaspora market listing is not available yet.', 'info');
  } else {
    ui.toast('Design updated', 'success');
  }
  await router.replace('/tailor/listings');
});
onError(({ error }) => toastUserError(ui, error, 'Could not update the design.', 'design:update'));

function submit() {
  if (!title.value.trim() || saving.value) return;
  void save();
}
</script>

<template>
  <!-- ═══ Loading, form-shaped skeleton ═══ -->
  <template v-if="loading">
    <TailorTopBar title="Edit design" to="/tailor/listings" />
    <div class="px-5 py-6 space-y-6">
      <div class="flex gap-3">
        <div v-for="i in 3" :key="i" class="tui-skeleton w-20 h-20 rounded-xl" />
      </div>
      <div v-for="i in 2" :key="`f-${i}`">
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

  <template v-else-if="design">
    <TailorTopBar title="Edit design" to="/tailor/listings" />

    <section class="px-5 py-6 space-y-6 pb-8">
      <PhotoUploader
        v-model="photos"
        tone="tui"
        :initial-refs="initialPhotos"
        :max="6"
        kind="design"
        label="Photos"
        hint="First photo is the cover. Up to 6 portrait photos."
        @update:refs="(refs) => (photoRefs = refs)"
      />

      <label class="block">
        <span class="block text-xs leading-4 font-medium text-tui-body mb-2">Design name</span>
        <span class="tui-input">
          <input v-model="title" type="text" placeholder="e.g. Embroidered agbada in navy" />
        </span>
      </label>

      <label class="block">
        <span class="block text-xs leading-4 font-medium text-tui-body mb-2">Price (NGN)</span>
        <span class="tui-input">
          <input v-model="price" type="text" inputmode="numeric" placeholder="45000" />
        </span>
        <span v-if="isPremium" class="tui-cap block mt-2">
          Premium catalog, unlocked for Premium clients.
        </span>
      </label>

      <div>
        <span class="block text-xs leading-4 font-medium text-tui-body mb-2">Catalog</span>
        <div class="space-y-2">
          <TailorOptionCard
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
          </TailorOptionCard>
        </div>
      </div>

      <TailorAudiencePicker v-model="targetGender" label="Audience" />

      <TailorDiasporaPicker v-model:diaspora="diaspora" v-model:season="season" />
    </section>

    <!-- ═══ Pinned save bar ═══ -->
    <div class="tui-action-bar">
      <button
        type="button"
        class="tui-btn tui-btn-primary tui-btn-lg w-full"
        :disabled="!title.trim() || saving"
        @click="submit"
      >
        <span v-if="saving" class="tui-spin" />
        <template v-else>Save changes</template>
      </button>
    </div>
  </template>

  <!-- ═══ Not found ═══ -->
  <template v-else>
    <TailorTopBar title="Edit design" to="/tailor/listings" />
    <div class="flex flex-col items-center text-center px-5 py-16">
      <div class="w-16 h-16 rounded-[20px] bg-tui-panel grid place-items-center text-tui-mute">
        <TIcon name="hanger" :size="28" />
      </div>
      <h2 class="tui-h2 mt-4">Design not found</h2>
      <p class="tui-body mt-1 max-w-[280px]">It may have been removed, or the link is old.</p>
      <RouterLink to="/tailor/listings" class="tui-btn tui-btn-secondary tui-btn-md mt-4">
        Back to listings
      </RouterLink>
    </div>
  </template>
</template>
