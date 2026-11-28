<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useRouter, RouterLink } from 'vue-router';
import { useRequest, useForm } from 'alova/client';
import TailorTopBar from '@/components/tailor/TailorTopBar.vue';
import TailorOptionCard from '@/components/tailor/TailorOptionCard.vue';
import TailorAudiencePicker from '@/components/tailor/TailorAudiencePicker.vue';
import TailorDiasporaPicker from '@/components/tailor/TailorDiasporaPicker.vue';
import PhotoUploader from '@/components/ui/PhotoUploader.vue';
import { catalogsApi } from '@/services/api/catalogs';
import { designsApi } from '@/services/api/designs';
import { useAuthStore } from '@/stores/auth';
import { useUiStore } from '@/stores/ui';
import { defaultTargetGender } from '@/utils/content-pref';
import type { DesignSeason, TargetGender } from '@/types/domain';
import { toastUserError } from '@/utils/user-error';

const router = useRouter();
const ui = useUiStore();
const auth = useAuthStore();

const title = ref('');
const price = ref('');
const catalogId = ref('');
const photos = ref<string[]>([]);
const photoRefs = ref<{ id?: string; url: string }[]>([]);
const targetGender = ref<TargetGender>(defaultTargetGender(auth.user?.gender));
// Diaspora market opt-in (itta-api diaspora support, live since 2026-11-17). Off by default: a tailor has
// to be willing to ship abroad before a design is offered there.
const diaspora = ref(false);
const season = ref<DesignSeason>('all-season');

// The signed-in tailor's own catalogs. /catalogs filters `providerId` by the
// owning USER id, so use the auth user id (not the profile id).
const { data: catalogsRes } = useRequest(
  () => catalogsApi.list({ providerId: auth.authUser?.id ?? '', perPage: 50 }),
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
      diaspora: diaspora.value,
      season: diaspora.value ? season.value : null,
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

onSuccess(async ({ data }) => {
  // The server drops fields it does not know. If we asked for the Diaspora
  // market and the saved design did not come back tagged, say so instead of
  // letting the tailor believe it is listed there (itta-api diaspora support, live since 2026-11-17).
  if (diaspora.value && data?.diaspora !== true) {
    ui.toast('Design published. Diaspora market listing is not available yet.', 'info');
  } else {
    ui.toast('Design published', 'success');
  }
  await router.replace('/tailor/listings');
});

onError(({ error }) => {
  // Surfaces 422 ValidationException message (and any other request error).
  toastUserError(ui, error, 'Could not publish the design.', 'design:create');
});
</script>

<template>
  <TailorTopBar title="New design" to="/tailor/listings" />

  <!-- ═══ Form, the tui form pattern: 12/16 labels, 48px inputs,
       24px field rhythm, 32px between groups, pinned publish bar. ═══ -->
  <section class="px-5 py-6 space-y-6 pb-8">
    <PhotoUploader
      v-model="photos"
      tone="tui"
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
      <div v-if="!catalogs.length" class="tui-panel-card">
        <p class="tui-body">
          You have no catalogs yet.
          <RouterLink
            to="/tailor/listings/catalogs/new"
            class="font-semibold text-tui-accent whitespace-nowrap"
          >
            Create one first ›
          </RouterLink>
        </p>
      </div>
      <div v-else class="space-y-2">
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

  <!-- ═══ Pinned publish bar ═══ -->
  <div class="tui-action-bar">
    <button
      type="button"
      class="tui-btn tui-btn-primary tui-btn-lg w-full"
      :disabled="!title.trim() || !catalogId || saving"
      @click="save"
    >
      <span v-if="saving" class="tui-spin" />
      <template v-else>Publish design</template>
    </button>
  </div>
</template>
