<script setup lang="ts">
import { ref } from 'vue';

interface Props {
  modelValue: string[];
  max?: number;
  label?: string;
  hint?: string;
}
const props = withDefaults(defineProps<Props>(), { max: 4 });
const emit = defineEmits<{ 'update:modelValue': [v: string[]] }>();

const fileInput = ref<HTMLInputElement | null>(null);

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(new Error('Read failed'));
    r.readAsDataURL(file);
  });
}

async function pick(event: Event) {
  const input = event.target as HTMLInputElement;
  const files = Array.from(input.files ?? []);
  if (!files.length) return;
  const remaining = props.max - props.modelValue.length;
  const allowed = files.slice(0, Math.max(0, remaining));
  const dataUrls = await Promise.all(allowed.map(readAsDataUrl));
  emit('update:modelValue', [...props.modelValue, ...dataUrls]);
  input.value = '';
}

function removeAt(i: number) {
  emit('update:modelValue', props.modelValue.filter((_, idx) => idx !== i));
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
      <button
        v-if="modelValue.length < max"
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
    <p v-if="hint" class="text-[10px] text-ink-3 mt-1.5">{{ hint }}</p>
    <input
      ref="fileInput"
      type="file"
      accept="image/*"
      multiple
      class="hidden"
      @change="pick"
    />
  </div>
</template>
