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

interface Props {
  modelValue: string[];
  max?: number;
  label?: string;
  hint?: string;
  /**
   * Uploads one file and resolves to the stored media `{ id, url }`. Defaults to
   * the generic image-upload endpoint; pass a custom one (e.g. the avatar endpoint)
   * to route the file elsewhere. Images are ALWAYS uploaded — never data URLs.
   */
  uploader?: (file: File) => Promise<UploadedImage>;
  /** Known { id, url } for pre-existing images (edit screens) so their ids survive. */
  initialRefs?: { id?: string; url: string }[];
  /** Media spec to enforce (aspect, min dimensions, output quality). Defaults to 'design'. */
  kind?: MediaKind;
}
const props = withDefaults(defineProps<Props>(), { max: 4, kind: 'design' });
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
    error.value = 'Could not read that file — please try again.';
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
  } catch {
    error.value = 'Could not upload that image — please try again.';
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
</script>

<template>
  <div>
    <div v-if="label" class="text-xs font-bold text-ink-2 mb-2 flex items-center justify-between">
      <span>{{ label }}</span>
      <span class="text-ink-3 font-semibold">{{ modelValue.length }}/{{ max }}</span>
    </div>
    <div class="grid grid-cols-4 gap-2">
      <div
        v-for="(src, i) in modelValue"
        :key="i"
        class="relative rounded-[12px] overflow-hidden bg-warm"
        :style="tileAspect"
      >
        <img :src="src" alt="" class="w-full h-full object-cover" />
        <button
          type="button"
          class="absolute top-1 right-1 w-6 h-6 rounded-full bg-navy-1/80 text-white grid place-items-center text-xs hover:bg-coral transition-colors"
          aria-label="Remove"
          @click="removeAt(i)"
        >
          ×
        </button>
      </div>
      <!-- Per-file uploading placeholders. -->
      <div
        v-for="n in uploading"
        :key="`up-${n}`"
        class="rounded-[12px] bg-warm grid place-items-center"
        :style="tileAspect"
      >
        <span class="w-5 h-5 rounded-full border-2 border-gold border-t-transparent animate-spin" />
      </div>
      <button
        v-if="modelValue.length + uploading < max"
        type="button"
        class="rounded-[12px] border-2 border-dashed border-line bg-white grid place-items-center hover:border-gold hover:bg-gold-light/30 transition-colors"
        :style="tileAspect"
        @click="openPicker"
      >
        <div class="text-center">
          <svg
            viewBox="0 0 24 24"
            class="w-5 h-5 stroke-ink-3 fill-none mx-auto"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z" />
            <circle cx="12" cy="13" r="4" />
          </svg>
          <div class="text-[10px] text-ink-3 mt-1">Add</div>
        </div>
      </button>
    </div>
    <p v-if="error" class="text-[10px] text-coral mt-1.5">{{ error }}</p>
    <p v-else-if="effectiveHint" class="text-[10px] text-ink-3 mt-1.5">{{ effectiveHint }}</p>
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
      @cropped="onCropped"
    />
  </div>
</template>
