<script setup lang="ts">
// Curator design submission form. Photo set + title + category + sub-category
// + designer (existing dropdown or new) + optional moderator notes. Submits
// into the curator queue; backend then moderates before public publish.
import { computed, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useRequest } from '@/services/alova';
import TopBar from '@/components/layout/TopBar.vue';
import AppInput from '@/components/ui/AppInput.vue';
import AppButton from '@/components/ui/AppButton.vue';
import BottomActionBar from '@/components/layout/BottomActionBar.vue';
import PhotoUploader from '@/components/ui/PhotoUploader.vue';
import AppBottomSheet from '@/components/ui/AppBottomSheet.vue';
import TargetGenderPicker from '@/components/ui/TargetGenderPicker.vue';
import { curatorApi, designersApi, CATEGORY_TREE } from '@/services/api/curator';
import { useAuthStore } from '@/stores/auth';
import { useUiStore } from '@/stores/ui';
import { defaultTargetGender } from '@/utils/content-pref';
import type { FashionDesigner, TargetGender } from '@/types/domain';

const router = useRouter();
const ui = useUiStore();
const auth = useAuthStore();

const photos = ref<string[]>([]);
const title = ref('');
const categoryKey = ref<string>('');
const subCategory = ref('');
const designerId = ref<string | undefined>(undefined);
const designerName = ref('');
const targetGender = ref<TargetGender>(defaultTargetGender(auth.user?.gender));
const notes = ref('');

const submitting = ref(false);

const selectedCategory = computed(() => CATEGORY_TREE.find((c) => c.key === categoryKey.value));
const subOptions = computed(() => selectedCategory.value?.subs ?? []);

watch(categoryKey, () => {
  subCategory.value = '';
});

const canSubmit = computed(
  () =>
    photos.value.length > 0 &&
    title.value.trim().length > 1 &&
    categoryKey.value.length > 0 &&
    designerName.value.trim().length > 1,
);

// ─── Designer combobox ────────────────────────────────────────────────────

const showDesignerSheet = ref(false);
const designerSearch = ref('');
const {
  data: designerRes,
  send: searchDesigners,
  loading: searchingDesigners,
} = useRequest(
  () => designersApi.list({ search: designerSearch.value || undefined, perPage: 20 }),
  { immediate: false },
);
const designerHits = computed<FashionDesigner[]>(() => designerRes.value?.data ?? []);

function openDesignerSheet() {
  designerSearch.value = '';
  showDesignerSheet.value = true;
  void searchDesigners();
}

function pickDesigner(d: FashionDesigner) {
  designerId.value = d.id;
  designerName.value = d.name;
  showDesignerSheet.value = false;
}

function useNewDesigner() {
  designerId.value = undefined;
  designerName.value = designerSearch.value.trim();
  showDesignerSheet.value = false;
}

let searchTimer: ReturnType<typeof setTimeout> | null = null;
watch(designerSearch, () => {
  if (!showDesignerSheet.value) return;
  if (searchTimer) clearTimeout(searchTimer);
  searchTimer = setTimeout(() => void searchDesigners(), 220);
});

// ─── Submit ───────────────────────────────────────────────────────────────

async function submit() {
  if (!canSubmit.value || submitting.value) return;
  submitting.value = true;
  try {
    await curatorApi.submit({
      title: title.value.trim(),
      images: photos.value,
      category: selectedCategory.value?.label ?? categoryKey.value,
      subCategory: subCategory.value || undefined,
      designerId: designerId.value,
      designerName: designerName.value.trim(),
      targetGender: targetGender.value,
      notes: notes.value.trim() || undefined,
    });
    ui.toast('Submission queued for review', 'success');
    void router.replace('/curator/library');
  } catch (err) {
    ui.toast(err instanceof Error ? err.message : 'Could not submit', 'error');
  } finally {
    submitting.value = false;
  }
}
</script>

<template>
  <TopBar title="Submit design" back-fallback="/curator" />

  <section class="px-5 py-4 grid gap-5 pb-32">
    <PhotoUploader
      v-model="photos"
      :max="6"
      kind="design"
      label="Design photos"
      hint="3:4 portrait, at least 600×800. First photo is the cover. Up to 6."
    />

    <AppInput
      v-model="title"
      label="Design title"
      placeholder="e.g. Embroidered ivory agbada with gold trim"
    />

    <!-- Category picker, segmented chip list. -->
    <div>
      <label class="block text-[12px] font-bold text-ink-2 mb-1.5">Category</label>
      <div class="flex flex-wrap gap-1.5">
        <button
          v-for="c in CATEGORY_TREE"
          :key="c.key"
          type="button"
          :class="[
            'text-[12px] font-semibold px-3 py-1.5 rounded-full border transition-colors',
            categoryKey === c.key
              ? 'bg-navy-1 border-navy-1 text-white'
              : 'border-line text-ink-2 hover:border-gold',
          ]"
          @click="categoryKey = c.key"
        >
          {{ c.label }}
        </button>
      </div>
    </div>

    <!-- Sub-category, only when a category is picked. -->
    <div v-if="subOptions.length">
      <label class="block text-[12px] font-bold text-ink-2 mb-1.5">Sub-category</label>
      <div class="flex flex-wrap gap-1.5">
        <button
          v-for="sub in subOptions"
          :key="sub"
          type="button"
          :class="[
            'text-[12px] font-semibold px-3 py-1.5 rounded-full border transition-colors',
            subCategory === sub
              ? 'bg-gold border-gold text-navy-1'
              : 'border-line text-ink-2 hover:border-gold',
          ]"
          @click="subCategory = sub"
        >
          {{ sub }}
        </button>
      </div>
    </div>

    <!-- Designer combobox -->
    <div>
      <label class="block text-[12px] font-bold text-ink-2 mb-1.5">Designer</label>
      <button
        type="button"
        class="w-full bg-white border border-line rounded-card px-3.5 py-3 text-left flex items-center justify-between hover:border-gold transition-colors"
        @click="openDesignerSheet"
      >
        <span :class="designerName ? 'text-sm text-ink-1 font-bold' : 'text-sm text-ink-3'">
          {{ designerName || 'Pick or add a designer' }}
        </span>
        <svg viewBox="0 0 24 24" class="w-4 h-4 stroke-ink-3 fill-none" stroke-width="2" stroke-linecap="round">
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>
      <p v-if="designerName && !designerId" class="text-[11px] text-gold-dark mt-1.5">
        New designer — backend will create on submit.
      </p>
    </div>

    <TargetGenderPicker v-model="targetGender" label="Audience" />

    <!-- Notes -->
    <div>
      <label class="block text-[12px] font-bold text-ink-2 mb-1.5">Notes for the moderator (optional)</label>
      <textarea
        v-model="notes"
        rows="3"
        placeholder="Source, season, anything the moderator should know."
        class="w-full bg-white border border-line rounded-card px-3.5 py-2.5 text-sm text-ink-1 placeholder:text-ink-3 focus:border-gold focus:outline-none focus:ring-[3px] focus:ring-gold/20 resize-none"
      />
    </div>
  </section>

  <BottomActionBar
    label="Submit for review"
    variant="primary"
    :disabled="!canSubmit"
    :loading="submitting"
    @click="submit"
  />

  <!-- Designer picker sheet -->
  <AppBottomSheet v-model="showDesignerSheet" title="Pick designer" sub="Search the registry or add a new one.">
    <AppInput
      v-model="designerSearch"
      label=""
      placeholder="Search designers…"
    />
    <div class="mt-3 max-h-[40vh] overflow-y-auto -mx-2 px-2">
      <div v-if="searchingDesigners && !designerHits.length" class="text-center text-ink-3 text-sm py-4">
        Searching…
      </div>
      <button
        v-for="d in designerHits"
        :key="d.id"
        type="button"
        class="w-full text-left px-3 py-2.5 rounded-card hover:bg-warm/60 transition-colors flex items-center justify-between"
        @click="pickDesigner(d)"
      >
        <span>
          <span class="block text-sm font-bold text-ink-1">{{ d.name }}</span>
          <span v-if="d.origin" class="block text-[11px] text-ink-3">{{ d.origin }}</span>
        </span>
        <svg viewBox="0 0 24 24" class="w-4 h-4 stroke-ink-3 fill-none" stroke-width="2" stroke-linecap="round">
          <polyline points="9 18 15 12 9 6" />
        </svg>
      </button>
      <div
        v-if="designerSearch.trim() && !designerHits.some((d) => d.name.toLowerCase() === designerSearch.trim().toLowerCase())"
        class="border-t border-line/60 mt-2 pt-2"
      >
        <AppButton variant="ghost" class="w-full" @click="useNewDesigner">
          + Add "{{ designerSearch.trim() }}" as new designer
        </AppButton>
      </div>
    </div>
  </AppBottomSheet>
</template>
