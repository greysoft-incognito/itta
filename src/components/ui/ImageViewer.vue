<script setup lang="ts">
// Full-screen, swipeable image viewer. Used across every detail page
// (designs / fabrics / products / orders / milestones / disputes) so the
// behaviour is uniform: tap an image → opens here, swipe horizontally to
// browse the rest of the gallery, pinch-to-zoom (native), tap X or Esc to
// close. Teleported to body so it sits above modals + bottom sheets.
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue';
import { useBackDismiss } from '@/composables/useBackDismiss';

interface Props {
  modelValue: boolean;
  images: string[];
  initialIndex?: number;
  alt?: string;
}
const props = withDefaults(defineProps<Props>(), { initialIndex: 0, alt: '' });
const emit = defineEmits<{ (e: 'update:modelValue', v: boolean): void }>();

const idx = ref(props.initialIndex);
const scroller = ref<HTMLElement | null>(null);

function close() {
  emit('update:modelValue', false);
}

useBackDismiss(() => props.modelValue, close);

function onScroll() {
  const el = scroller.value;
  if (!el) return;
  const w = el.clientWidth;
  if (!w) return;
  idx.value = Math.round(el.scrollLeft / w);
}

function jumpTo(i: number) {
  const el = scroller.value;
  if (!el) return;
  el.scrollTo({ left: el.clientWidth * i, behavior: 'instant' as ScrollBehavior });
  idx.value = i;
}

function onKey(e: KeyboardEvent) {
  if (!props.modelValue) return;
  if (e.key === 'Escape') close();
  if (e.key === 'ArrowRight' && idx.value < props.images.length - 1) jumpTo(idx.value + 1);
  if (e.key === 'ArrowLeft' && idx.value > 0) jumpTo(idx.value - 1);
}

watch(
  () => props.modelValue,
  async (open) => {
    if (open) {
      document.body.style.overflow = 'hidden';
      idx.value = Math.max(0, Math.min(props.initialIndex, props.images.length - 1));
      await nextTick();
      jumpTo(idx.value);
    } else {
      document.body.style.overflow = '';
    }
  },
);

onMounted(() => window.addEventListener('keydown', onKey));
onUnmounted(() => {
  window.removeEventListener('keydown', onKey);
  document.body.style.overflow = '';
});

const slides = computed(() => (props.images.length ? props.images : ['']));
</script>

<template>
  <Teleport to="body">
    <Transition
      enter-active-class="transition-opacity duration-150"
      leave-active-class="transition-opacity duration-150"
      enter-from-class="opacity-0"
      leave-to-class="opacity-0"
    >
      <div
        v-if="modelValue"
        class="fixed inset-0 z-[100] bg-black flex flex-col"
        role="dialog"
        aria-modal="true"
        aria-label="Image viewer"
      >
        <!-- Top bar -->
        <header
          class="relative z-10 flex items-center justify-between px-4 text-white"
          style="padding-top: max(0.875rem, env(safe-area-inset-top)); padding-bottom: 0.625rem"
        >
          <button
            type="button"
            class="w-9 h-9 rounded-full bg-white/10 grid place-items-center hover:bg-white/20 transition-colors"
            aria-label="Close"
            @click="close"
          >
            <svg
              viewBox="0 0 24 24"
              class="w-5 h-5 stroke-white fill-none"
              stroke-width="2"
              stroke-linecap="round"
            >
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
          <div v-if="slides.length > 1" class="text-[12px] font-bold tabular-nums tracking-wider">
            {{ idx + 1 }} / {{ slides.length }}
          </div>
          <span v-else class="w-9 h-9" />
          <span class="w-9 h-9" />
        </header>

        <!-- Swipeable slides -->
        <div
          ref="scroller"
          class="flex-1 flex overflow-x-auto snap-x snap-mandatory no-scrollbar"
          @scroll.passive="onScroll"
        >
          <div
            v-for="(src, i) in slides"
            :key="i"
            class="shrink-0 w-full h-full snap-start snap-always flex items-center justify-center"
          >
            <img
              v-if="src"
              :src="src"
              :alt="alt"
              class="max-w-full max-h-full object-contain select-none"
              draggable="false"
              style="touch-action: pinch-zoom"
            />
          </div>
        </div>

        <!-- Bottom dots -->
        <footer
          v-if="slides.length > 1"
          class="relative z-10 flex justify-center gap-1.5"
          style="padding-bottom: max(1rem, env(safe-area-inset-bottom)); padding-top: 0.75rem"
        >
          <button
            v-for="(_, i) in slides"
            :key="i"
            type="button"
            :class="[
              'h-1.5 rounded-full transition-all duration-200',
              i === idx ? 'w-5 bg-white' : 'w-1.5 bg-white/40',
            ]"
            :aria-label="`Image ${i + 1}`"
            @click="jumpTo(i)"
          />
        </footer>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.no-scrollbar::-webkit-scrollbar {
  display: none;
}
.no-scrollbar {
  scrollbar-width: none;
}
</style>
