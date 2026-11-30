<script setup lang="ts">
// Curator design submission form. Photo set + title + category + sub-category
// + designer (existing dropdown or new) + optional moderator notes. Doubles
// as the edit form when mounted at the edit route (pending submissions, and
// rejected ones being fixed for resubmission)
// (param :id present): pre-fills from curatorApi.submissionDetail and posts
// the diff via updateSubmission instead of submit.
defineOptions({ name: 'CuratorSubmitPage' });
import { computed, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { invalidateCache } from 'alova';
import { alova, useRequest } from '@/services/alova';
import TopBar from '@/components/layout/TopBar.vue';
import AppInput from '@/components/ui/AppInput.vue';
import AppButton from '@/components/ui/AppButton.vue';
import BottomActionBar from '@/components/layout/BottomActionBar.vue';
import PhotoUploader from '@/components/ui/PhotoUploader.vue';
import AppBottomSheet from '@/components/ui/AppBottomSheet.vue';
import TargetGenderPicker from '@/components/ui/TargetGenderPicker.vue';
import AppToggle from '@/components/ui/AppToggle.vue';
import { SEASON_OPTIONS } from '@/utils/diaspora';
import {
  curatorApi,
  designersApi,
  CATEGORY_TREE,
  CURATOR_STATS_CACHE,
  CURATOR_SUBMISSIONS_CACHE,
} from '@/services/api/curator';
import { useAuthStore } from '@/stores/auth';
import { useUiStore } from '@/stores/ui';
import { defaultTargetGender } from '@/utils/content-pref';
import type { DesignSeason, FashionDesigner, TargetGender } from '@/types/domain';
import { toastUserError } from '@/utils/user-error';

const router = useRouter();
const route = useRoute();
const ui = useUiStore();
const auth = useAuthStore();

// Edit mode when the route carries an :id param. The detail page links here
// for PENDING submissions (revise before review) and for REJECTED ones,
// where saving the edit sends the submission back to `pending`.
const editId = computed<string | undefined>(() => {
  const id = route.params.id;
  return typeof id === 'string' && id ? id : undefined;
});
const isEdit = computed(() => !!editId.value);
const resubmitting = ref(false);

const photos = ref<string[]>([]);
const title = ref('');
const categoryKey = ref<string>('');
const subCategory = ref('');
const designerId = ref<string | undefined>(undefined);
const designerName = ref('');
const targetGender = ref<TargetGender>(defaultTargetGender(auth.user?.gender));
// Diaspora-market tags (itta-api diaspora support, live since 2026-11-17): a curator can put a submission
// forward for the Diaspora market and say which season it suits.
const diaspora = ref(false);
const season = ref<DesignSeason>('all-season');
const notes = ref('');

const submitting = ref(false);

// In edit mode, pull the existing submission and seed the form from the response
// (onSuccess, no need to mirror the data ref through a watcher). Category
// resolves via the label match (the API stores the label string, the form
// drives the chip selection by key).
useRequest(() => curatorApi.submissionDetail(editId.value as string), {
  immediate: isEdit.value,
})
  .onSuccess(({ data: s }) => {
    if (!s) return;

    resubmitting.value = s.status === 'rejected';
    photos.value = [...s.images];
    title.value = s.title;
    categoryKey.value = CATEGORY_TREE.find((c) => c.label === s.category)?.key ?? '';
    subCategory.value = s.subCategory ?? '';
    designerId.value = s.designerId ?? undefined;
    designerName.value = s.designerName;
    targetGender.value = s.targetGender ?? defaultTargetGender(auth.user?.gender);
    diaspora.value = s.diaspora === true;
    season.value = s.season ?? 'all-season';
    notes.value = s.notes ?? '';
  })
  .onError(({ error }) => {
    toastUserError(ui, error, 'Could not load submission');
  });

const selectedCategory = computed(() => CATEGORY_TREE.find((c) => c.key === categoryKey.value));
const subOptions = computed(() => selectedCategory.value?.subs ?? []);

// A sub-category belongs to its category, so drop one the new category lacks.
watch(categoryKey, () => {
  if (!subOptions.value.includes(subCategory.value)) subCategory.value = '';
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
    const payload = {
      title: title.value.trim(),
      images: photos.value,
      category: selectedCategory.value?.label ?? categoryKey.value,
      subCategory: subCategory.value || undefined,
      designerId: designerId.value,
      designerName: designerName.value.trim(),
      targetGender: targetGender.value,
      diaspora: diaspora.value,
      season: diaspora.value ? season.value : null,
      notes: notes.value.trim() || undefined,
    };
    if (isEdit.value && editId.value) {
      await curatorApi.updateSubmission(editId.value, payload);
      // Invalidate the queue + stats (every cached tab variant, matched by name)
      // and this submission's detail so the destination shows fresh data on mount.
      await invalidateCache([
        ...alova.snapshots.match(CURATOR_SUBMISSIONS_CACHE),
        ...alova.snapshots.match(CURATOR_STATS_CACHE),
        curatorApi.submissionDetail(editId.value),
      ]);
      ui.toast(resubmitting.value ? 'Resubmitted for review' : 'Submission updated', 'success');
      void router.replace(`/curator/library/${editId.value}`);
    } else {
      await curatorApi.submit(payload);
      await invalidateCache([
        ...alova.snapshots.match(CURATOR_SUBMISSIONS_CACHE),
        ...alova.snapshots.match(CURATOR_STATS_CACHE),
      ]);
      ui.toast('Submission queued for review', 'success');
      void router.replace('/curator/library');
    }
  } catch (err) {
    toastUserError(ui, err, 'Could not save');
  } finally {
    submitting.value = false;
  }
}
</script>

<template>
  <!-- /curator/submit is reachable two ways: as a top-level bottom-nav
       tab (new submission, no back button per the no-back-on-top-level
       rule), or as ?edit=:id from a library row (nested, needs back). -->
  <TopBar
    :title="isEdit ? 'Edit submission' : 'Submit design'"
    :show-back="isEdit"
    :back-fallback="isEdit && editId ? `/curator/library/${editId}` : '/curator'"
  />

  <section class="px-5 py-4 grid gap-5 pb-32 bg-white">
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
        <svg
          viewBox="0 0 24 24"
          class="w-4 h-4 stroke-ink-3 fill-none"
          stroke-width="2"
          stroke-linecap="round"
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>
      <p v-if="designerName && !designerId" class="text-[11px] text-gold-dark mt-1.5">
        New designer, added when you submit.
      </p>
    </div>

    <TargetGenderPicker v-model="targetGender" label="Audience" />

    <!-- Diaspora market -->
    <div>
      <span class="block text-xs font-medium text-cui-body mb-1.5">Diaspora market</span>
      <div class="flex items-center gap-3 border border-cui-line rounded-btn px-3.5 py-3">
        <div class="flex-1 min-w-0">
          <div class="text-sm font-semibold text-cui-ink">Suitable for clients abroad</div>
          <div class="text-xs text-cui-mute mt-0.5 leading-snug">
            Shows in the Diaspora market once approved.
          </div>
        </div>
        <AppToggle v-model="diaspora" aria-label="Suitable for clients abroad" />
      </div>
      <div v-if="diaspora" class="grid grid-cols-3 gap-2 mt-2">
        <button
          v-for="opt in SEASON_OPTIONS"
          :key="opt.value"
          type="button"
          :class="[
            'py-2.5 rounded-btn border text-xs font-semibold transition-colors',
            season === opt.value
              ? 'border-cui-accent bg-cui-accent/10 text-cui-accent-deep'
              : 'border-cui-line text-cui-body hover:bg-cui-panel',
          ]"
          @click="season = opt.value"
        >
          {{ opt.label }}
        </button>
      </div>
    </div>

    <!-- Notes -->
    <div>
      <label class="block text-[12px] font-bold text-ink-2 mb-1.5"
        >Notes for the moderator (optional)</label
      >
      <textarea
        v-model="notes"
        rows="3"
        placeholder="Source, season, anything the moderator should know."
        class="w-full bg-white border border-line rounded-card px-3.5 py-2.5 text-sm text-ink-1 placeholder:text-ink-3 focus:border-gold focus:outline-none focus:ring-[3px] focus:ring-gold/20 resize-none"
      />
    </div>
  </section>

  <BottomActionBar
    :label="resubmitting ? 'Resubmit for review' : isEdit ? 'Save changes' : 'Submit for review'"
    variant="primary"
    :disabled="!canSubmit"
    :loading="submitting"
    @click="submit"
  />

  <!-- Designer picker sheet -->
  <AppBottomSheet
    v-model="showDesignerSheet"
    title="Pick designer"
    sub="Search the registry or add a new one."
  >
    <AppInput v-model="designerSearch" label="" placeholder="Search designers…" />
    <div class="mt-3 max-h-[40vh] overflow-y-auto -mx-2 px-2">
      <div
        v-if="searchingDesigners && !designerHits.length"
        class="text-center text-ink-3 text-sm py-4"
      >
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
        <svg
          viewBox="0 0 24 24"
          class="w-4 h-4 stroke-ink-3 fill-none"
          stroke-width="2"
          stroke-linecap="round"
        >
          <polyline points="9 18 15 12 9 6" />
        </svg>
      </button>
      <div
        v-if="
          designerSearch.trim() &&
          !designerHits.some((d) => d.name.toLowerCase() === designerSearch.trim().toLowerCase())
        "
        class="border-t border-line/60 mt-2 pt-2"
      >
        <AppButton variant="ghost" class="w-full" @click="useNewDesigner">
          + Add "{{ designerSearch.trim() }}" as new designer
        </AppButton>
      </div>
    </div>
  </AppBottomSheet>
</template>
