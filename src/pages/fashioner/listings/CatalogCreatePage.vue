<script setup lang="ts">
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import TopBar from '@/components/layout/TopBar.vue';
import AppInput from '@/components/ui/AppInput.vue';
import AppButton from '@/components/ui/AppButton.vue';
import PhotoUploader from '@/components/ui/PhotoUploader.vue';
import { createCatalog } from '@/data/mock';
import { useUiStore } from '@/stores/ui';
import { useGamificationTracker } from '@/composables/useGamificationTracker';

const router = useRouter();
const ui = useUiStore();
const { track } = useGamificationTracker();

// Demo: the signed-in fashioner is fash-001
const MY_ID = 'fash-001';

const name = ref('');
const visibility = ref<'public' | 'premium'>('public');
const cover = ref<string[]>([]);
const saving = ref(false);

async function save() {
  if (!name.value.trim() || saving.value) return;
  saving.value = true;
  await new Promise((r) => setTimeout(r, 300));
  const created = createCatalog(MY_ID, {
    name: name.value.trim(),
    visibility: visibility.value,
    coverPhotos: cover.value,
  });
  saving.value = false;
  track('catalog-created', {
    forRole: 'fashioner',
    key: `cat-${created.id}`,
  });
  ui.toast('Catalog created', 'success');
  await router.replace('/fashioner/listings');
}
</script>

<template>
  <TopBar title="New catalog" back-fallback="/fashioner/listings" />

  <section class="px-5 py-5 grid gap-5">
    <AppInput v-model="name" label="Catalog name" placeholder="e.g. Royal agbada collection" />

    <div>
      <div class="text-xs font-bold text-ink-2 mb-2">Visibility</div>
      <div class="grid gap-2.5">
        <button
          type="button"
          :class="[
            'text-left bg-white border-[1.5px] rounded-card p-4 transition-colors',
            visibility === 'public' ? 'border-navy-1 bg-navy-1/[0.03]' : 'border-line hover:border-gold',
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
            'text-left bg-white border-[1.5px] rounded-card p-4 transition-colors',
            visibility === 'premium' ? 'border-navy-1 bg-navy-1/[0.03]' : 'border-line hover:border-gold',
          ]"
          @click="visibility = 'premium'"
        >
          <div class="flex items-center justify-between">
            <div class="text-sm font-bold text-ink-1 flex items-center gap-1.5">
              Premium
              <span class="text-[8px] font-extrabold bg-gold text-navy-1 px-1.5 py-0.5 rounded tracking-wider">ITTA PLUS</span>
            </div>
            <span v-if="visibility === 'premium'" class="text-teal">✓</span>
          </div>
          <p class="text-[12px] text-ink-3 mt-0.5">Only Itta Plus subscribers see full designs. Non-subscribers see blurred previews.</p>
        </button>
      </div>
    </div>

    <PhotoUploader v-model="cover" :max="1" label="Cover image" hint="Used as the catalog thumbnail." />
  </section>

  <div class="fixed left-0 right-0 bottom-0 z-40 px-5 pt-4 pb-7 bg-gradient-to-t from-cream via-cream/95 to-transparent">
    <AppButton variant="primary" :disabled="!name.trim()" :loading="saving" @click="save">
      Create catalog
    </AppButton>
  </div>
</template>
