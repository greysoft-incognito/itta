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
const toneClass: Record<NonNullable<Props['tone']>, string> = {
  navy: 'bg-navy-1 text-gold',
  gold: 'bg-gold text-navy-1',
  warm: 'bg-warm text-navy-3',
  // Tailor-side ("Atelier Console") tone — indigo tint on slate initials.
  // Additive so tailor surfaces get an on-language avatar without forking
  // the image-fallback logic; never use on client surfaces.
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
      class="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#4DE87A] border-2 border-white z-10"
    />
  </div>
</template>
