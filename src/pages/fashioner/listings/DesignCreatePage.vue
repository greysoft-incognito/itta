<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRouter, RouterLink } from 'vue-router';
import TopBar from '@/components/layout/TopBar.vue';
import AppInput from '@/components/ui/AppInput.vue';
import AppButton from '@/components/ui/AppButton.vue';
import PhotoUploader from '@/components/ui/PhotoUploader.vue';
import { createDesign } from '@/data/mock';
import { fashionersApi } from '@/services/api/fashioners';
import { useUiStore } from '@/stores/ui';
import type { Catalog } from '@/types/domain';

const router = useRouter();
const ui = useUiStore();

const MY_ID = 'fash-001';

const title = ref('');
const price = ref('');
const catalogId = ref('');
const photos = ref<string[]>([]);
const catalogs = ref<Catalog[]>([]);
const saving = ref(false);

const selectedCatalog = computed(() => catalogs.value.find((c) => c.id === catalogId.value));
const isPremium = computed(() => selectedCatalog.value?.visibility === 'premium');

onMounted(async () => {
  const me = await fashionersApi.detail(MY_ID);
  catalogs.value = me?.catalogs ?? [];
  if (catalogs.value.length) catalogId.value = catalogs.value[0]!.id;
});

async function save() {
  if (!title.value.trim() || !catalogId.value || saving.value) return;
  saving.value = true;
  await new Promise((r) => setTimeout(r, 300));
  createDesign(MY_ID, {
    title: title.value.trim(),
    catalogId: catalogId.value,
    price: Number(price.value) || 0,
    isPremium: isPremium.value,
    photos: photos.value,
  });
  saving.value = false;
  ui.toast('Design published', 'success');
  await router.replace('/fashioner/listings');
}
</script>

<template>
  <TopBar title="New design" back-fallback="/fashioner/listings" />

  <section class="px-5 py-5 grid gap-5">
    <PhotoUploader v-model="photos" :max="6" label="Photos" hint="First photo is the cover. Up to 6." />

    <AppInput v-model="title" label="Design name" placeholder="e.g. Embroidered agbada in navy" />

    <AppInput
      v-model="price"
      type="text"
      inputmode="numeric"
      label="Price (NGN)"
      placeholder="45000"
      :hint="isPremium ? 'Premium catalog — shown as “Itta Plus” to non-subscribers.' : undefined"
    />

    <div>
      <div class="text-xs font-bold text-ink-2 mb-2">Catalog</div>
      <div v-if="!catalogs.length" class="text-sm text-ink-3 bg-warm rounded-card p-4">
        You have no catalogs yet.
        <RouterLink to="/fashioner/listings/catalogs/new" class="text-navy-1 font-bold">Create one first →</RouterLink>
      </div>
      <div v-else class="grid gap-2">
        <button
          v-for="c in catalogs"
          :key="c.id"
          type="button"
          :class="[
            'flex items-center justify-between px-4 py-3 rounded-card border-[1.5px] text-left transition-colors',
            catalogId === c.id ? 'border-navy-1 bg-navy-1/[0.03]' : 'border-line hover:border-gold',
          ]"
          @click="catalogId = c.id"
        >
          <div>
            <div class="text-sm font-bold text-ink-1">{{ c.name }}</div>
            <div class="text-[11px] text-ink-3">{{ c.designCount }} designs · {{ c.visibility }}</div>
          </div>
          <span v-if="catalogId === c.id" class="text-teal">✓</span>
        </button>
      </div>
    </div>
  </section>

  <div class="fixed left-0 right-0 bottom-0 z-40 px-5 pt-4 pb-7 bg-gradient-to-t from-cream via-cream/95 to-transparent">
    <AppButton variant="primary" :disabled="!title.trim() || !catalogId" :loading="saving" @click="save">
      Publish design
    </AppButton>
  </div>
</template>
