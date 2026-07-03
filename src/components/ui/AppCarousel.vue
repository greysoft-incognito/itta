<script setup lang="ts" generic="T">
import { onBeforeUnmount, onMounted, ref } from 'vue';

interface Props {
  slides: T[];
  intervalMs?: number;
  arrows?: boolean;
  dots?: boolean;
  heightClass?: string;
}
const props = withDefaults(defineProps<Props>(), {
  intervalMs: 4500,
  arrows: true,
  dots: true,
  heightClass: 'h-[200px]',
});

const idx = ref(0);
let timer: ReturnType<typeof setInterval> | null = null;

function go(delta: number) {
  const total = props.slides.length || 1;
  idx.value = (idx.value + delta + total) % total;
}
function jumpTo(i: number) {
  idx.value = i;
}
function start() {
  if (timer || props.slides.length <= 1) return;
  timer = setInterval(() => go(1), props.intervalMs);
}
function stop() {
  if (timer) clearInterval(timer);
  timer = null;
}
onMounted(start);
onBeforeUnmount(stop);
</script>

<template>
  <div
    :class="['relative mx-5 rounded-[22px] overflow-hidden', heightClass]"
    @mouseenter="stop"
    @mouseleave="start"
  >
    <div
      class="flex h-full transition-transform duration-500 ease-out"
      :style="{ transform: `translateX(-${idx * 100}%)` }"
    >
      <div v-for="(slide, i) in slides" :key="i" class="min-w-full h-full relative overflow-hidden">
        <slot name="slide" :slide="slide" :index="i" />
      </div>
    </div>
    <template v-if="arrows && slides.length > 1">
      <button
        class="absolute top-1/2 left-2.5 -translate-y-1/2 w-7 h-7 rounded-full bg-white/20 backdrop-blur grid place-items-center"
        aria-label="Previous"
        @click="go(-1)"
      >
        <svg
          viewBox="0 0 24 24"
          class="w-3.5 h-3.5 stroke-white fill-none"
          stroke-width="2.5"
          stroke-linecap="round"
        >
          <polyline points="15 18 9 12 15 6" />
        </svg>
      </button>
      <button
        class="absolute top-1/2 right-2.5 -translate-y-1/2 w-7 h-7 rounded-full bg-white/20 backdrop-blur grid place-items-center"
        aria-label="Next"
        @click="go(1)"
      >
        <svg
          viewBox="0 0 24 24"
          class="w-3.5 h-3.5 stroke-white fill-none"
          stroke-width="2.5"
          stroke-linecap="round"
        >
          <polyline points="9 6 15 12 9 18" />
        </svg>
      </button>
    </template>
    <div v-if="dots && slides.length > 1" class="absolute bottom-2.5 right-4 flex gap-1.5">
      <button
        v-for="(_, i) in slides"
        :key="i"
        :class="[
          'h-1.5 rounded-full transition-all duration-300',
          i === idx ? 'w-4 bg-white' : 'w-1.5 bg-white/35',
        ]"
        :aria-label="`Slide ${i + 1}`"
        @click="jumpTo(i)"
      />
    </div>
  </div>
</template>
