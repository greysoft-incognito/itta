<script setup lang="ts">
import { ref, watch } from 'vue';
import { uploadsApi, type UploadedImage } from '@/services/api/uploads';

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
}
const props = withDefaults(defineProps<Props>(), { max: 4 });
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

// Keep the id-bearing refs in step with the URL model (uploads, removals, and
// pre-existing images seeded via `initialRefs`).
watch(
  [() => props.modelValue, () => props.initialRefs],
  () => {
    for (const ref of props.initialRefs ?? []) if (ref.id) urlToId.set(ref.url, ref.id);
    emit('update:refs', props.modelValue.map((url) => ({ url, id: urlToId.get(url) })));
  },
  { immediate: true, deep: true },
);

function defaultUploader(file: File): Promise<UploadedImage> {
  return Promise.resolve(uploadsApi.image(file));
}

async function pick(event: Event) {
  const input = event.target as HTMLInputElement;
  const files = Array.from(input.files ?? []);
  input.value = '';
  if (!files.length) return;

  const remaining = props.max - props.modelValue.length - uploading.value;
  const allowed = files.slice(0, Math.max(0, remaining));
  if (!allowed.length) return;

  error.value = '';
  const upload = props.uploader ?? defaultUploader;
  uploading.value += allowed.length;

  for (const file of allowed) {
    try {
      const media = await upload(file);
      urlToId.set(media.url, media.id);
      emit('update:modelValue', [...props.modelValue, media.url]);
    } catch {
      error.value = 'Could not upload that image — please try again.';
    } finally {
      uploading.value -= 1;
    }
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
        class="relative aspect-square rounded-[12px] overflow-hidden bg-warm"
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
        class="aspect-square rounded-[12px] bg-warm grid place-items-center"
      >
        <span class="w-5 h-5 rounded-full border-2 border-gold border-t-transparent animate-spin" />
      </div>
      <button
        v-if="modelValue.length + uploading < max"
        type="button"
        class="aspect-square rounded-[12px] border-2 border-dashed border-line bg-white grid place-items-center hover:border-gold hover:bg-gold-light/30 transition-colors"
        @click="openPicker"
      >
        <div class="text-center">
          <svg viewBox="0 0 24 24" class="w-5 h-5 stroke-ink-3 fill-none mx-auto" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z" />
            <circle cx="12" cy="13" r="4" />
          </svg>
          <div class="text-[10px] text-ink-3 mt-1">Add</div>
        </div>
      </button>
    </div>
    <p v-if="error" class="text-[10px] text-coral mt-1.5">{{ error }}</p>
    <p v-else-if="hint" class="text-[10px] text-ink-3 mt-1.5">{{ hint }}</p>
    <input
      ref="fileInput"
      type="file"
      accept="image/jpeg,image/png,image/webp"
      multiple
      class="hidden"
      @change="pick"
    />
  </div>
</template>
