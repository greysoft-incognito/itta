<script setup lang="ts">
// Bottom-sheet image cropper. Receives a raw image data URL + MediaKind,
// shows a draggable / zoomable crop frame at the spec's aspect ratio, and
// emits the cropped result as a File ready for FormData upload. Caller is
// responsible for the file picker step; this component owns the crop UX
// + the canvas → Blob conversion only.
import { computed, ref, watch } from 'vue';
import { Cropper, type CropperResult } from 'vue-advanced-cropper';
import 'vue-advanced-cropper/dist/style.css';
import AppBottomSheet from '@/components/ui/AppBottomSheet.vue';
import AppButton from '@/components/ui/AppButton.vue';
import { MEDIA_SPECS, validateDimensions, type MediaKind } from '@/utils/media-spec';

interface Props {
  modelValue: boolean;
  /** Raw image as a data URL, supplied by the parent's file picker. */
  source: string | null;
  /** Filename the cropped File should carry. Falls back to "image.jpg". */
  filename?: string | null;
  kind: MediaKind;
}
const props = defineProps<Props>();
const emit = defineEmits<{
  'update:modelValue': [v: boolean];
  cropped: [file: File];
}>();

const cropperRef = ref<InstanceType<typeof Cropper> | null>(null);
const error = ref<string | null>(null);
const saving = ref(false);

const spec = computed(() => MEDIA_SPECS[props.kind]);

const open = computed({
  get: () => props.modelValue,
  set: (v) => emit('update:modelValue', v),
});

function close() {
  open.value = false;
}

watch(open, (isOpen) => {
  if (isOpen) {
    error.value = null;
    saving.value = false;
  }
});

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('toBlob returned null'))),
      type,
      quality,
    );
  });
}

function pickedFilename(): string {
  const fromInput = props.filename ?? '';
  const base = fromInput.replace(/\.[^.]+$/, '') || `crop-${Date.now().toString(36)}`;
  // Output is always image/jpeg per the MediaSpec, so coerce the extension.
  return `${base}.jpg`;
}

async function save() {
  if (saving.value) return;
  const cropper = cropperRef.value;
  if (!cropper) return;
  const result: CropperResult = cropper.getResult();
  if (!result.canvas) {
    error.value = 'Could not produce a cropped image. Try again.';
    return;
  }
  const dimErr = validateDimensions(result.canvas.width, result.canvas.height, spec.value);
  if (dimErr) {
    error.value = dimErr;
    return;
  }
  saving.value = true;
  try {
    const blob = await canvasToBlob(result.canvas, spec.value.outputType, spec.value.outputQuality);
    const file = new File([blob], pickedFilename(), { type: spec.value.outputType });
    emit('cropped', file);
    close();
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Could not export the crop.';
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <AppBottomSheet v-model="open" :title="`Crop · ${spec.label}`" :sub="spec.hint">
    <div class="bg-warm/50 rounded-card overflow-hidden cropper-frame">
      <Cropper
        v-if="source"
        ref="cropperRef"
        :src="source"
        :stencil-props="{
          aspectRatio: spec.aspect,
          movable: true,
          resizable: true,
        }"
        :auto-zoom="true"
        :default-boundaries="'fill'"
        background-class="cropper-bg"
      />
      <div v-else class="aspect-square grid place-items-center text-ink-3 text-sm">No image</div>
    </div>

    <p v-if="error" class="mt-3 text-[12px] text-coral bg-coral-light/60 rounded-md px-3 py-2">
      {{ error }}
    </p>

    <div class="flex items-center gap-2 mt-4">
      <button
        type="button"
        class="px-4 py-2.5 rounded-btn text-xs font-bold text-ink-2 hover:bg-warm/40 transition-colors"
        :disabled="saving"
        @click="close"
      >
        Cancel
      </button>
      <AppButton
        variant="primary"
        class="flex-1"
        :loading="saving"
        :disabled="!source || saving"
        @click="save"
      >
        Use this crop
      </AppButton>
    </div>
  </AppBottomSheet>
</template>

<style>
/* Constrain the cropper to a reasonable height inside the sheet. */
.cropper-frame {
  height: min(60vh, 480px);
}
.cropper-bg {
  background: #1b1f24;
}
</style>
