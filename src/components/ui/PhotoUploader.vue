<script setup lang="ts">
// Multi-image uploader. Each picked file is routed through the shared
// ImageCropperSheet (aspect + min-dimensions enforced from MediaSpec), then
// the cropped File is shipped to the upload endpoint via uploadsApi.image
// (FormData/multipart on the axios Alova instance). The model holds the
// stored media URLs; refs ({id,url}) are emitted alongside for callers that
// submit ids.
import { computed, ref, watch } from 'vue';
import { uploadsApi, type UploadedImage } from '@/services/api/uploads';
import ImageCropperSheet from '@/components/ui/ImageCropperSheet.vue';
import { MEDIA_SPECS, readAsDataUrl, validateFile, type MediaKind } from '@/utils/media-spec';
import { userErrorMessage } from '@/utils/user-error';

interface Props {
  modelValue: string[];
  max?: number;
  label?: string;
  hint?: string | null;
  /**
   * Uploads one file and resolves to the stored media `{ id, url }`. Defaults to
   * the generic image-upload endpoint; pass a custom one (e.g. the avatar endpoint)
   * to route the file elsewhere. Images are ALWAYS uploaded, never data URLs.
   */
  uploader?: ((file: File) => Promise<UploadedImage>) | null;
  /** Known { id, url } for pre-existing images (edit screens) so their ids survive. */
  initialRefs?: { id?: string; url: string }[] | null;
  /** Media spec to enforce (aspect, min dimensions, output quality). Defaults to 'design'. */
  kind?: MediaKind;
  /**
   * Visual tone. Both render the shared itta indigo/slate system -
   * 'client' (default) uses cui-* tokens, 'tui' the tailor namespace.
   * Kept as two branches so the upload/crop logic stays single-source -
   * same pattern as AppAvatar's tui tone.
   */
  tone?: 'client' | 'tui';
}
const props = withDefaults(defineProps<Props>(), {
  max: 4,
  label: '',
  hint: null,
  uploader: null,
  initialRefs: null,
  kind: 'design',
  tone: 'client',
});
const emit = defineEmits<{
  'update:modelValue': [v: string[]];
  // Aligned media references for callers that submit ids (e.g. review photos).
  'update:refs': [v: { id?: string; url: string }[]];
}>();

const fileInput = ref<HTMLInputElement | null>(null);
const uploading = ref(0);
const error = ref('');
// Remembers the media id for each uploaded URL so we can emit {id,url} refs.
const urlToId = new Map<string, string>();

// Cropper sheet state.
const cropperOpen = ref(false);
const cropperSource = ref<string | null>(null);
const cropperFilename = ref<string | null>(null);

const spec = computed(() => MEDIA_SPECS[props.kind]);
const effectiveHint = computed(() => props.hint ?? spec.value.hint);

// Keep the id-bearing refs in step with the URL model.
watch(
  [() => props.modelValue, () => props.initialRefs],
  () => {
    for (const ref of props.initialRefs ?? []) if (ref.id) urlToId.set(ref.url, ref.id);
    emit(
      'update:refs',
      props.modelValue.map((url) => ({ url, id: urlToId.get(url) })),
    );
  },
  { immediate: true, deep: true },
);

function defaultUploader(file: File): Promise<UploadedImage> {
  return Promise.resolve(uploadsApi.image(file));
}

async function pick(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = '';
  if (!file) return;

  // No room? Just stop here.
  if (props.modelValue.length + uploading.value >= props.max) return;

  const err = validateFile(file, spec.value);
  if (err) {
    error.value = err;
    return;
  }

  error.value = '';
  try {
    cropperSource.value = await readAsDataUrl(file);
    cropperFilename.value = file.name;
    cropperOpen.value = true;
  } catch {
    error.value = 'Could not read that file, please try again.';
  }
}

async function onCropped(file: File) {
  if (props.modelValue.length + uploading.value >= props.max) return;
  const upload = props.uploader ?? defaultUploader;
  uploading.value += 1;
  try {
    const media = await upload(file);
    urlToId.set(media.url, media.id);
    emit('update:modelValue', [...props.modelValue, media.url]);
  } catch (err) {
    console.error('[itta:upload]', err);
    error.value = userErrorMessage(err, 'Could not upload that image, please try again.');
  } finally {
    uploading.value -= 1;
    cropperSource.value = null;
    cropperFilename.value = null;
  }
}

function removeAt(i: number) {
  emit(
    'update:modelValue',
    props.modelValue.filter((_, idx) => idx !== i),
  );
}

function openPicker() {
  fileInput.value?.click();
}

const tileAspect = computed(() => ({ aspectRatio: String(spec.value.aspect) }));

// Tone → class map. Same system in both namespaces.
const c = computed(() =>
  props.tone === 'tui'
    ? {
        label: 'text-xs leading-4 font-medium text-tui-body mb-2 flex items-center justify-between',
        counter: 'text-tui-mute font-medium tabular-nums',
        tile: 'relative rounded-[12px] overflow-hidden bg-tui-panel',
        remove:
          'absolute top-1 right-1 w-6 h-6 rounded-full bg-tui-ink/80 text-white grid place-items-center text-xs hover:bg-tui-err transition-colors',
        uploadingTile: 'rounded-[12px] bg-tui-panel grid place-items-center',
        spinner:
          'w-5 h-5 rounded-full border-2 border-tui-accent border-t-transparent animate-spin',
        addTile:
          'rounded-[12px] border-2 border-dashed border-tui-line bg-white grid place-items-center hover:border-tui-accent hover:bg-tui-accent/5 transition-colors',
        addIcon: 'w-5 h-5 stroke-current text-tui-mute fill-none mx-auto',
        addText: 'text-xs leading-4 text-tui-mute mt-1',
        error: 'text-xs leading-4 text-tui-err mt-2',
        hint: 'text-xs leading-4 text-tui-mute mt-2',
      }
    : {
        label: 'text-xs leading-4 font-medium text-cui-body mb-2 flex items-center justify-between',
        counter: 'text-cui-mute font-medium tabular-nums',
        tile: 'relative rounded-[12px] overflow-hidden bg-cui-panel',
        remove:
          'absolute top-1 right-1 w-6 h-6 rounded-full bg-cui-ink/80 text-white grid place-items-center text-xs hover:bg-cui-err transition-colors',
        uploadingTile: 'rounded-[12px] bg-cui-panel grid place-items-center',
        spinner:
          'w-5 h-5 rounded-full border-2 border-cui-accent border-t-transparent animate-spin',
        addTile:
          'rounded-[12px] border-2 border-dashed border-cui-line bg-white grid place-items-center hover:border-cui-accent hover:bg-cui-accent/5 transition-colors',
        addIcon: 'w-5 h-5 stroke-current text-cui-mute fill-none mx-auto',
        addText: 'text-xs leading-4 text-cui-mute mt-1',
        error: 'text-xs leading-4 text-cui-err mt-2',
        hint: 'text-xs leading-4 text-cui-mute mt-2',
      },
);
</script>

<template>
  <div>
    <div v-if="label" :class="c.label">
      <span>{{ label }}</span>
      <span :class="c.counter">{{ modelValue.length }}/{{ max }}</span>
    </div>
    <div class="grid grid-cols-4 gap-2">
      <div v-for="(src, i) in modelValue" :key="i" :class="c.tile" :style="tileAspect">
        <img :src="src" alt="" class="w-full h-full object-cover" />
        <button type="button" :class="c.remove" aria-label="Remove" @click="removeAt(i)">×</button>
      </div>
      <!-- Per-file uploading placeholders. -->
      <div v-for="n in uploading" :key="`up-${n}`" :class="c.uploadingTile" :style="tileAspect">
        <span :class="c.spinner" />
      </div>
      <button
        v-if="modelValue.length + uploading < max"
        type="button"
        :class="c.addTile"
        :style="tileAspect"
        @click="openPicker"
      >
        <div class="text-center">
          <svg
            viewBox="0 0 24 24"
            :class="c.addIcon"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z" />
            <circle cx="12" cy="13" r="4" />
          </svg>
          <div :class="c.addText">Add</div>
        </div>
      </button>
    </div>
    <p v-if="error" :class="c.error">{{ error }}</p>
    <p v-else-if="effectiveHint" :class="c.hint">{{ effectiveHint }}</p>
    <input
      ref="fileInput"
      type="file"
      accept="image/jpeg,image/png,image/webp"
      class="hidden"
      @change="pick"
    />

    <ImageCropperSheet
      v-model="cropperOpen"
      :source="cropperSource"
      :filename="cropperFilename"
      :kind="kind"
      :tone="tone"
      @cropped="onCropped"
    />
  </div>
</template>
