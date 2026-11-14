<script setup lang="ts">
// Bottom-sheet image cropper. Receives a raw image data URL + MediaKind,
// shows a draggable / zoomable crop frame at the spec's aspect ratio, and
// emits the cropped result as a File ready for FormData upload. Caller is
// responsible for the file picker step; this component owns the crop UX
// + the canvas → Blob conversion only. The export is capped at 2000px a
// side (above every MediaSpec minimum): a full-resolution phone photo is
// several MB and takes ~30s to upload on a slow line, for no visible gain.
import { computed, ref, watch } from 'vue';
import { Cropper, type CropperResult } from 'vue-advanced-cropper';
import 'vue-advanced-cropper/dist/style.css';
import AppBottomSheet from '@/components/ui/AppBottomSheet.vue';
import AppButton from '@/components/ui/AppButton.vue';
import TailorSheet from '@/components/tailor/TailorSheet.vue';
import { MEDIA_SPECS, validateDimensions, type MediaKind } from '@/utils/media-spec';
import { userErrorMessage } from '@/utils/user-error';

interface Props {
  modelValue: boolean;
  /** Raw image as a data URL, supplied by the parent's file picker. */
  source: string | null;
  /** Filename the cropped File should carry. Falls back to "image.jpg". */
  filename?: string | null;
  kind: MediaKind;
  /**
   * Visual tone, threaded down from PhotoUploader. 'client' (default) keeps
   * the original sheet/button skin; 'tui' renders the tailor language
   * (TailorSheet chrome + tui buttons). Crop logic is tone-agnostic.
   */
  tone?: 'client' | 'tui';
}
const props = withDefaults(defineProps<Props>(), {
  filename: null,
  tone: 'client',
});

const sheetComponent = computed(() => (props.tone === 'tui' ? TailorSheet : AppBottomSheet));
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
    console.error('[itta:crop]', err);
    error.value = userErrorMessage(err, 'Could not export the crop, try again.');
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <component :is="sheetComponent" v-model="open" :title="`Crop · ${spec.label}`" :sub="spec.hint">
    <div
      :class="[
        'overflow-hidden cropper-frame',
        tone === 'tui' ? 'bg-tui-panel rounded-2xl' : 'bg-cui-panel rounded-card',
      ]"
    >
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
        :canvas="{ maxWidth: 2000, maxHeight: 2000 }"
        :default-boundaries="'fill'"
        background-class="cropper-bg"
      />
      <div
        v-else
        :class="[
          'aspect-square grid place-items-center text-sm',
          tone === 'tui' ? 'text-tui-mute' : 'text-cui-mute',
        ]"
      >
        No image
      </div>
    </div>

    <p
      v-if="error"
      :class="[
        'mt-3 text-xs rounded-md px-3 py-2',
        tone === 'tui' ? 'text-tui-err bg-tui-err/5' : 'text-cui-err bg-cui-err/5',
      ]"
    >
      {{ error }}
    </p>

    <div v-if="tone === 'tui'" class="flex items-center gap-3 mt-4">
      <button
        type="button"
        class="tui-btn tui-btn-secondary tui-btn-lg"
        :disabled="saving"
        @click="close"
      >
        Cancel
      </button>
      <button
        type="button"
        class="tui-btn tui-btn-primary tui-btn-lg flex-1"
        :disabled="!source || saving"
        @click="save"
      >
        <span v-if="saving" class="tui-spin" />
        <template v-else>Use this crop</template>
      </button>
    </div>
    <div v-else class="flex items-center gap-2 mt-4">
      <button
        type="button"
        class="px-4 py-2.5 rounded-btn text-xs font-semibold text-cui-body hover:bg-cui-panel transition-colors"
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
  </component>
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
