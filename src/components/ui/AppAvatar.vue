<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { initialsOf } from '@/utils/format';

interface Props {
  name?: string;
  /** API-provided avatar url. No url (or a broken one) → initials. */
  src?: string;
  initials?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  shape?: 'circle' | 'square';
  tone?: 'navy' | 'gold' | 'warm' | 'tui';
  online?: boolean;
}
const props = withDefaults(defineProps<Props>(), {
  name: '',
  src: '',
  initials: '',
  size: 'md',
  shape: 'square',
  tone: 'warm',
  online: false,
});

const sizeClass: Record<NonNullable<Props['size']>, string> = {
  xs: 'w-7 h-7 text-[11px]',
  sm: 'w-9 h-9 text-xs',
  md: 'w-11 h-11 text-sm',
  lg: 'w-16 h-16 text-lg',
  xl: 'w-[72px] h-[72px] text-2xl',
};
// Tone names are the caller-facing API (unchanged); the paint maps to the
// itta system: navy→ink, gold→accent, warm→panel. `tui` is the tailor-side
// name for the soft-indigo tint, same system, tailor namespace.
const toneClass: Record<NonNullable<Props['tone']>, string> = {
  navy: 'bg-cui-ink text-white',
  gold: 'bg-cui-accent text-white',
  warm: 'bg-cui-panel text-cui-slate',
  tui: 'bg-tui-accent/10 text-tui-accent-deep',
};

const initialsText = computed(() =>
  (props.initials || (props.name ? initialsOf(props.name) : '?')).toUpperCase(),
);

const resolvedSrc = computed(() => props.src || null);

const failed = ref(false);
watch(resolvedSrc, () => {
  failed.value = false;
});

function onError() {
  failed.value = true;
}
</script>

<template>
  <div
    :class="[
      'relative inline-flex items-center justify-center font-bold font-display select-none flex-shrink-0 overflow-hidden',
      sizeClass[props.size],
      toneClass[props.tone],
      shape === 'circle' ? 'rounded-full' : 'rounded-[14px]',
    ]"
  >
    <img
      v-if="resolvedSrc && !failed"
      :src="resolvedSrc"
      :alt="name ?? ''"
      loading="lazy"
      class="absolute inset-0 w-full h-full object-cover"
      @error="onError"
    />
    <span v-else>{{ initialsText }}</span>
    <span
      v-if="online"
      class="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-cui-ok border-2 border-white z-10"
    />
  </div>
</template>
