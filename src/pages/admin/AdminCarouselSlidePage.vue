<script setup lang="ts">
// Add / edit one home carousel slide: wide banner upload + preview, copy, tag,
// link (collection / in-app path or URL / none), active flag and an optional
// schedule. `/admin/carousel/new` creates; `/admin/carousel/:id` edits.
import { computed, reactive, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useRequest } from '@/services/alova';
import {
  adminApi,
  type AdminCarouselLinkType,
  type AdminCarouselSlideInput,
  type AdminCarouselTagTone,
} from '@/services/api/admin';
import { uploadsApi } from '@/services/api/uploads';
import { useAdminAction } from '@/composables/useAdminAction';
import { useUiStore } from '@/stores/ui';
import { toastUserError, userErrorMessage } from '@/utils/user-error';
import AdminPageHeader from '@/components/admin/AdminPageHeader.vue';
import AdminCollectionPicker from '@/components/admin/AdminCollectionPicker.vue';
import AppToggle from '@/components/ui/AppToggle.vue';
import ConfirmSheet from '@/components/ui/ConfirmSheet.vue';

const route = useRoute();
const router = useRouter();
const ui = useUiStore();

const id = route.params.id as string | undefined;
const isNew = computed(() => !id);

const TONES: Array<{ tone: AdminCarouselTagTone; label: string; swatch: string }> = [
  { tone: 'gold', label: 'Gold', swatch: 'bg-gold' },
  { tone: 'coral', label: 'Coral', swatch: 'bg-coral' },
  { tone: 'teal', label: 'Teal', swatch: 'bg-teal' },
];

interface SlideForm {
  title: string;
  subtitle: string;
  tagLabel: string;
  tagTone: AdminCarouselTagTone | '';
  imageMediaId: string;
  previewUrl: string;
  linkType: AdminCarouselLinkType;
  linkTarget: string;
  active: boolean;
  startsAt: string;
  endsAt: string;
}

const form = reactive<SlideForm>({
  title: '',
  subtitle: '',
  tagLabel: '',
  tagTone: '',
  imageMediaId: '',
  previewUrl: '',
  linkType: 'collection',
  linkTarget: '',
  active: true,
  startsAt: '',
  endsAt: '',
});

const formError = ref('');

/** ISO timestamp → the `YYYY-MM-DDTHH:mm` a datetime-local input expects (local time). */
function toLocalInput(value: string | null): string {
  if (!value) {
    return '';
  }

  const date = new Date(value);
  const offsetMs = date.getTimezoneOffset() * 60_000;

  return new Date(date.getTime() - offsetMs).toISOString().slice(0, 16);
}

/** datetime-local value (local time) → ISO, or null when blank. */
function fromLocalInput(value: string): string | null {
  if (!value) {
    return null;
  }

  return new Date(value).toISOString();
}

// ── Load (edit) ──

const {
  data: slide,
  loading,
  error: loadError,
} = useRequest(() => adminApi.carouselSlide(id ?? ''), {
  immediate: !isNew.value,
});

watch(slide, (value) => {
  if (!value) {
    return;
  }

  form.title = value.title ?? '';
  form.subtitle = value.subtitle ?? '';
  form.tagLabel = value.tagLabel ?? '';
  form.tagTone = value.tagTone ?? '';
  form.imageMediaId = value.imageMediaId;
  form.previewUrl = value.imageUrl ?? '';
  form.linkType = value.linkType;
  form.linkTarget = value.linkTarget ?? '';
  form.active = value.active;
  form.startsAt = toLocalInput(value.startsAt);
  form.endsAt = toLocalInput(value.endsAt);
});

// ── Link ──

function setLinkType(type: AdminCarouselLinkType): void {
  form.linkType = type;
  form.linkTarget = '';
}

const collectionSlug = computed({
  get: () => form.linkTarget || null,
  set: (slug: string | null) => {
    form.linkTarget = slug ?? '';
  },
});

// ── Save ──

function payload(): AdminCarouselSlideInput {
  const tagLabel = form.tagLabel.trim();

  return {
    title: form.title.trim() || null,
    subtitle: form.subtitle.trim() || null,
    tagLabel: tagLabel || null,
    tagTone: tagLabel && form.tagTone ? form.tagTone : null,
    imageMediaId: form.imageMediaId,
    linkType: form.linkType,
    linkTarget: form.linkType === 'none' ? null : form.linkTarget.trim(),
    active: form.active,
    startsAt: fromLocalInput(form.startsAt),
    endsAt: fromLocalInput(form.endsAt),
  };
}

const { send: saveSlide, loading: saving } = useRequest(
  () => {
    if (id) {
      return adminApi.updateCarouselSlide(id, payload());
    }

    return adminApi.createCarouselSlide(payload());
  },
  { immediate: false },
)
  .onSuccess(() => {
    ui.toast(isNew.value ? 'Slide added' : 'Slide updated', 'success');
    void router.push('/admin/carousel');
  })
  .onError((event) => {
    formError.value = userErrorMessage(event.error, 'The slide could not be saved.');
  });

/** Client-side checks that mirror the API, so obvious gaps don't round-trip. */
function validationError(): string {
  if (!form.imageMediaId) {
    return 'Upload a slide image';
  }

  if (form.linkType !== 'none' && !form.linkTarget.trim()) {
    return 'Choose where this slide links to';
  }

  if (form.linkType === 'url' && !/^(\/|https?:\/\/)/.test(form.linkTarget.trim())) {
    return 'Links start with "/" (an app page) or http(s)://';
  }

  if (form.startsAt && form.endsAt && new Date(form.endsAt) <= new Date(form.startsAt)) {
    return 'The end must be after the start';
  }

  return '';
}

function save(): void {
  formError.value = validationError();

  if (formError.value) {
    return;
  }

  void saveSlide();
}

// ── Delete ──

const { run: remove } = useAdminAction(
  () => adminApi.deleteCarouselSlide(id ?? ''),
  'Slide removed',
  () => router.push('/admin/carousel'),
);

const showDeleteConfirm = ref(false);

function doDelete(): void {
  showDeleteConfirm.value = false;
  remove();
}

// ── Image upload ──

const fileInput = ref<HTMLInputElement | null>(null);
// The preview before the current upload attempt, restored if it fails.
let previousPreview = '';

const { send: upload, loading: uploading } = useRequest((file: File) => uploadsApi.image(file), {
  immediate: false,
})
  .onSuccess((event) => {
    form.imageMediaId = event.data.id;
  })
  .onError((event) => {
    // Back to the image the slide had before this attempt.
    form.previewUrl = previousPreview;
    toastUserError(ui, event.error, 'The image could not be uploaded.', 'admin:carousel-upload');
  });

function pickImage(): void {
  fileInput.value?.click();
}

function onFileChosen(event: Event): void {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = '';

  if (file) {
    // Preview the chosen file locally: upload URLs may not load from a private bucket.
    previousPreview = form.previewUrl;
    form.previewUrl = URL.createObjectURL(file);
    void upload(file);
  }
}
</script>

<template>
  <section class="max-w-5xl px-8 py-6 mx-auto">
    <div v-if="loading && !isNew" class="py-10 text-sm text-ink-3">Loading…</div>

    <div v-else-if="loadError && !isNew" class="py-10">
      <AdminPageHeader title="Slide not found" back="/admin/carousel" />
      <p class="text-sm text-ink-3">This slide may have been deleted.</p>
    </div>

    <template v-else>
      <AdminPageHeader
        :title="isNew ? 'New slide' : form.title || 'Edit slide'"
        sub="A wide, custom-designed banner shown in the home hero."
        back="/admin/carousel"
      >
        <template #actions>
          <button
            v-if="!isNew"
            class="px-3 py-2 text-sm font-bold text-coral"
            @click="showDeleteConfirm = true"
          >
            Delete
          </button>
          <button
            class="px-4 py-2 text-sm font-bold text-white bg-navy-1 rounded-btn disabled:opacity-50"
            :disabled="saving || uploading"
            @click="save"
          >
            {{ isNew ? 'Add slide' : 'Save changes' }}
          </button>
        </template>
      </AdminPageHeader>

      <p
        v-if="formError"
        class="px-3 py-2 mb-4 text-sm font-semibold border text-coral bg-coral/10 border-coral/30 rounded-btn"
      >
        {{ formError }}
      </p>

      <div class="grid gap-6">
        <!-- Image -->
        <div class="p-5 bg-white border border-line rounded-card">
          <div class="flex items-center justify-between mb-3">
            <div>
              <h2 class="text-xs font-semibold tracking-wider uppercase text-ink-3">Image</h2>
              <p class="text-[11px] text-ink-3 mt-0.5">Wide banner, e.g. 1600×700.</p>
            </div>
            <button
              type="button"
              class="bg-white border border-line text-sm font-bold px-3 py-1.5 rounded-btn disabled:opacity-50"
              :disabled="uploading"
              @click="pickImage"
            >
              {{ uploading ? 'Uploading…' : form.previewUrl ? 'Replace image' : 'Upload image' }}
            </button>
          </div>
          <div
            class="aspect-[16/7] w-full rounded-card border border-dashed border-line bg-warm overflow-hidden grid place-items-center"
          >
            <img
              v-if="form.previewUrl"
              :src="form.previewUrl"
              alt="Slide preview"
              class="object-cover w-full h-full"
            />
            <button
              v-else
              type="button"
              class="text-sm text-ink-3"
              :disabled="uploading"
              @click="pickImage"
            >
              {{ uploading ? 'Uploading…' : 'No image yet, click to upload' }}
            </button>
          </div>
          <input
            ref="fileInput"
            type="file"
            accept="image/*"
            class="hidden"
            @change="onFileChosen"
          />
        </div>

        <!-- Copy & tag -->
        <div class="grid gap-4 p-5 bg-white border border-line rounded-card">
          <h2 class="text-xs font-semibold tracking-wider uppercase text-ink-3">Content</h2>

          <label class="grid gap-1 text-sm">
            <span class="text-xs font-bold text-ink-2">Title</span>
            <input
              v-model="form.title"
              maxlength="120"
              class="px-3 py-2 text-sm bg-white border border-line rounded-btn"
            />
          </label>

          <label class="grid gap-1 text-sm">
            <span class="text-xs font-bold text-ink-2">Subtitle</span>
            <textarea
              v-model="form.subtitle"
              maxlength="300"
              rows="2"
              class="px-3 py-2 text-sm bg-white border border-line rounded-btn"
            />
          </label>

          <div class="grid grid-cols-[1fr_auto] gap-4 items-end">
            <label class="grid gap-1 text-sm">
              <span class="text-xs font-bold text-ink-2">Tag label</span>
              <input
                v-model="form.tagLabel"
                maxlength="40"
                placeholder="e.g. Spotlight"
                class="px-3 py-2 text-sm bg-white border border-line rounded-btn"
              />
            </label>
            <div>
              <span class="block mb-1 text-xs font-bold text-ink-2">Tone</span>
              <div class="flex gap-1.5 pb-1">
                <button
                  v-for="option in TONES"
                  :key="option.tone"
                  type="button"
                  :aria-label="option.label"
                  :title="option.label"
                  :disabled="!form.tagLabel.trim()"
                  :class="[
                    'w-7 h-7 rounded-full border-2 disabled:opacity-30',
                    option.swatch,
                    form.tagTone === option.tone ? 'border-navy-1' : 'border-transparent',
                  ]"
                  @click="form.tagTone = form.tagTone === option.tone ? '' : option.tone"
                />
              </div>
            </div>
          </div>
        </div>

        <!-- Link -->
        <div class="grid gap-3 p-5 bg-white border border-line rounded-card">
          <h2 class="text-xs font-semibold tracking-wider uppercase text-ink-3">Links to</h2>

          <select
            :value="form.linkType"
            class="max-w-xs px-3 py-2 text-sm bg-white border border-line rounded-btn"
            @change="
              setLinkType(($event.target as HTMLSelectElement).value as AdminCarouselLinkType)
            "
          >
            <option value="collection">Collection</option>
            <option value="url">Link</option>
            <option value="none">None</option>
          </select>

          <AdminCollectionPicker v-if="form.linkType === 'collection'" v-model="collectionSlug" />

          <div v-else-if="form.linkType === 'url'">
            <input
              v-model="form.linkTarget"
              placeholder="/marketplace or https://…"
              class="w-full px-3 py-2 text-sm bg-white border border-line rounded-btn"
            />
            <span class="block text-[11px] text-ink-3 mt-1">
              An app page starting with "/", or a full http(s) URL.
            </span>
          </div>

          <p v-else class="text-sm text-ink-3">This slide doesn't link anywhere.</p>
        </div>

        <!-- Visibility -->
        <div class="grid gap-4 p-5 bg-white border border-line rounded-card">
          <h2 class="text-xs font-semibold tracking-wider uppercase text-ink-3">Visibility</h2>

          <div class="flex items-center justify-between">
            <div>
              <span class="block text-sm font-bold text-ink-2">Active</span>
              <span class="block text-[11px] text-ink-3">Hidden slides never show.</span>
            </div>
            <AppToggle v-model="form.active" />
          </div>

          <div>
            <span class="block text-sm font-bold text-ink-2">Schedule (optional)</span>
            <span class="block text-[11px] text-ink-3 mb-2">
              Leave blank to show it as soon as it's active, with no end.
            </span>
            <div class="grid max-w-lg grid-cols-2 gap-4">
              <label class="grid gap-1">
                <span class="text-[11px] text-ink-3">Starts</span>
                <input
                  v-model="form.startsAt"
                  type="datetime-local"
                  class="px-2 py-2 text-sm bg-white border border-line rounded-btn"
                />
              </label>
              <label class="grid gap-1">
                <span class="text-[11px] text-ink-3">Ends</span>
                <input
                  v-model="form.endsAt"
                  type="datetime-local"
                  class="px-2 py-2 text-sm bg-white border border-line rounded-btn"
                />
              </label>
            </div>
          </div>
        </div>
      </div>
    </template>
  </section>

  <ConfirmSheet
    v-model="showDeleteConfirm"
    title="Delete this slide?"
    :body="`${form.title || 'This slide'} will be removed from the home carousel. This cannot be undone.`"
    confirm-label="Delete slide"
    variant="danger"
    @confirm="doDelete"
    @cancel="showDeleteConfirm = false"
  />
</template>
