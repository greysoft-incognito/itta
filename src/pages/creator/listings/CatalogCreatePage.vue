<script setup lang="ts">
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import TopBar from '@/components/layout/TopBar.vue';
import BottomActionBar from '@/components/layout/BottomActionBar.vue';
import AppInput from '@/components/ui/AppInput.vue';
import AppButton from '@/components/ui/AppButton.vue';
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

// Catalog creation is creator-gated server-side; the owner is derived from the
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
    forRole: 'creator',
    key: `cat-${created.id}`,
  });
  ui.toast('Catalog created', 'success');
  void router.replace('/creator/listings');
});

onError(() => ui.toast('Could not create catalog', 'error'));

function save() {
  if (!name.value.trim() || loading.value) return;
  void send();
}
</script>

<template>
  <TopBar title="New catalog" back-fallback="/creator/listings" />

  <section class="px-5 py-5 grid gap-5 bg-white">
    <AppInput v-model="name" label="Catalog name" placeholder="e.g. Royal agbada collection" />

    <div>
      <div class="text-xs font-bold text-ink-2 mb-2">Visibility</div>
      <div class="grid gap-2.5">
        <button
          type="button"
          :class="[
            'text-left bg-white border rounded-card p-4 transition-colors',
            visibility === 'public'
              ? 'border-navy-1 bg-navy-1/[0.03]'
              : 'border-line/50 hover:bg-warm/40',
          ]"
          @click="visibility = 'public'"
        >
          <div class="flex items-center justify-between">
            <div class="text-sm font-bold text-ink-1">Public</div>
            <span v-if="visibility === 'public'" class="text-teal">✓</span>
          </div>
          <p class="text-[12px] text-ink-3 mt-0.5">Anyone can browse and request these designs.</p>
        </button>
        <button
          type="button"
          :class="[
            'text-left bg-white border rounded-card p-4 transition-colors',
            visibility === 'premium'
              ? 'border-navy-1 bg-navy-1/[0.03]'
              : 'border-line/50 hover:bg-warm/40',
          ]"
          @click="visibility = 'premium'"
        >
          <div class="flex items-center justify-between">
            <div class="text-sm font-bold text-ink-1 flex items-center gap-1.5">
              Premium
              <span
                class="text-[8px] font-extrabold bg-gold text-navy-1 px-1.5 py-0.5 rounded tracking-wider"
                >ITTA PLUS</span
              >
            </div>
            <span v-if="visibility === 'premium'" class="text-teal">✓</span>
          </div>
          <p class="text-[12px] text-ink-3 mt-0.5">
            Only Itta Plus subscribers see full designs. Non-subscribers see blurred previews.
          </p>
        </button>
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
