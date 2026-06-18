<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useRequest } from '@/services/alova';
import TopBar from '@/components/layout/TopBar.vue';
import BottomActionBar from '@/components/layout/BottomActionBar.vue';
import AppInput from '@/components/ui/AppInput.vue';
import { catalogsApi } from '@/services/api/catalogs';
import { designsApi } from '@/services/api/designs';
import { useAuthStore } from '@/stores/auth';
import { useUiStore } from '@/stores/ui';

const route = useRoute();
const router = useRouter();
const ui = useUiStore();
const auth = useAuthStore();

const id = route.params.id as string;

const title = ref('');
const price = ref('');
const catalogId = ref('');

const { data: design, loading } = useRequest(() => designsApi.detail(id), { immediate: true });
watch(design, (d) => {
  if (!d) return;
  title.value = d.title;
  price.value = String(d.price ?? '');
  catalogId.value = d.catalogId ?? '';
});

const { data: catalogsRes } = useRequest(
  () => catalogsApi.list({ creatorId: auth.authUser?.id ?? '', perPage: 50 }),
  { immediate: !!auth.authUser },
);
const catalogs = computed(() => catalogsRes.value?.data ?? []);

const { send: save, loading: saving, onSuccess, onError } = useRequest(
  () =>
    designsApi.update(id, {
      title: title.value.trim(),
      price: Number(price.value) || 0,
      catalogId: catalogId.value || undefined,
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

  <main v-if="loading" class="min-h-[40vh] grid place-items-center text-ink-3 text-sm">Loading…</main>

  <template v-else-if="design">
    <section class="px-5 py-5 grid gap-5">
      <div v-if="design.imageUrl" class="rounded-card overflow-hidden bg-warm aspect-[4/3]">
        <img :src="design.imageUrl" alt="" class="w-full h-full object-cover" />
      </div>

      <AppInput v-model="title" label="Design name" placeholder="e.g. Embroidered agbada in navy" />
      <AppInput v-model="price" type="text" inputmode="numeric" label="Price (NGN)" placeholder="45000" />

      <div>
        <div class="text-xs font-bold text-ink-2 mb-2">Catalog</div>
        <div class="grid gap-2">
          <button
            v-for="c in catalogs"
            :key="c.id"
            type="button"
            :class="[
              'flex items-center justify-between px-4 py-3 rounded-card border text-left transition-colors',
              catalogId === c.id ? 'border-navy-1 bg-navy-1/[0.03]' : 'border-line/50 hover:bg-warm/40',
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

    <BottomActionBar
      label="Save changes"
      variant="primary"
      :disabled="!title.trim()"
      :loading="saving"
      @click="submit"
    />
  </template>

  <main v-else class="min-h-[40vh] grid place-items-center text-ink-3 text-sm">Design not found.</main>
</template>
