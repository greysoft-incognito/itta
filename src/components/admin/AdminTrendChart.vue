<script setup lang="ts">
// Single-series area chart with a crosshair tooltip, drawn in pixels from the
// container's measured width so text never stretches.
import { computed, onMounted, onUnmounted, ref } from 'vue';
import type { AdminMetricFormat, AdminMetricHistory } from '@/services/api/admin';
import { MetricFormatter } from '@/utils/admin-metrics';

const props = withDefaults(
  defineProps<{
    points: number[];
    buckets: string[];
    unit: AdminMetricHistory['unit'];
    format: AdminMetricFormat;
    label: string;
    height?: number;
  }>(),
  { height: 132 },
);

const PAD = { top: 10, right: 8, bottom: 20, left: 40 };

const root = ref<HTMLElement | null>(null);
const width = ref(0);
const hover = ref<number | null>(null);

let observer: ResizeObserver | null = null;

onMounted(() => {
  observer = new ResizeObserver(([entry]) => (width.value = entry?.contentRect.width ?? 0));
  if (root.value) observer.observe(root.value);
});
onUnmounted(() => observer?.disconnect());

const formatter = computed(() => new MetricFormatter(props.format));

const plot = computed(() => ({
  width: Math.max(0, width.value - PAD.left - PAD.right),
  height: props.height - PAD.top - PAD.bottom,
}));

// Rounds the top of the y-axis up to a readable step so ticks land on even values.
const yMax = computed(() => {
  const max = Math.max(...props.points, 0);

  if (max <= 0) return props.format === 'rating' ? 5 : 4;

  const magnitude = 10 ** Math.floor(Math.log10(max));
  const step =
    [1, 2, 2.5, 5, 10].map((m) => m * magnitude).find((s) => s * 4 >= max) ?? magnitude * 10;

  return props.format === 'count' ? Math.max(step * 4, 4) : step * 4;
});

const empty = computed(() => props.points.every((value) => !value));

const ticks = computed(() => (empty.value ? [0] : [0, 0.5, 1].map((t) => t * yMax.value)));

function x(i: number): number {
  const n = props.points.length;

  return PAD.left + (n <= 1 ? plot.value.width / 2 : (i / (n - 1)) * plot.value.width);
}

function y(value: number): number {
  return PAD.top + plot.value.height - (value / yMax.value) * plot.value.height;
}

const line = computed(() => props.points.map((v, i) => `${i ? 'L' : 'M'}${x(i)},${y(v)}`).join(''));

const area = computed(() => {
  if (!props.points.length) return '';

  const base = y(0);

  return `${line.value}L${x(props.points.length - 1)},${base}L${x(0)},${base}Z`;
});

const xLabels = computed(() => {
  const n = props.buckets.length;
  if (!n) return [];

  const picks = n <= 2 ? [0, n - 1] : [0, Math.floor((n - 1) / 2), n - 1];

  return [...new Set(picks)].map((i) => ({
    i,
    text: MetricFormatter.bucket(props.buckets[i]!, props.unit),
    anchor: i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle',
  }));
});

function onPointer(event: PointerEvent): void {
  const rect = (event.currentTarget as SVGElement).getBoundingClientRect();
  const n = props.points.length;
  if (!n) return;

  const ratio = (event.clientX - rect.left - PAD.left) / Math.max(1, plot.value.width);

  hover.value = Math.min(n - 1, Math.max(0, Math.round(ratio * (n - 1))));
}

const tooltip = computed(() => {
  if (hover.value === null) return null;

  const i = hover.value;
  const left = Math.min(Math.max(x(i), 70), width.value - 70);

  return {
    left,
    date: MetricFormatter.bucket(props.buckets[i] ?? '', props.unit, true),
    value: formatter.value.full(props.points[i] ?? 0),
  };
});
</script>

<template>
  <div ref="root" class="relative select-none" :style="{ height: `${height}px` }">
    <svg
      v-if="width"
      :width="width"
      :height="height"
      role="img"
      :aria-label="`${label} over time`"
      class="block touch-pan-y"
      @pointermove="onPointer"
      @pointerdown="onPointer"
      @pointerleave="hover = null"
    >
      <g>
        <template v-for="tick in ticks" :key="tick">
          <line
            :x1="PAD.left"
            :x2="width - PAD.right"
            :y1="y(tick)"
            :y2="y(tick)"
            class="stroke-line"
            :stroke-dasharray="tick ? '2 3' : undefined"
          />
          <text
            :x="PAD.left - 6"
            :y="y(tick)"
            text-anchor="end"
            dominant-baseline="middle"
            class="fill-ink-3 text-[10px]"
          >
            {{ formatter.compact(tick) }}
          </text>
        </template>
        <text
          v-for="l in xLabels"
          :key="l.i"
          :x="x(l.i)"
          :y="height - 4"
          :text-anchor="l.anchor"
          class="fill-ink-3 text-[10px]"
        >
          {{ l.text }}
        </text>
      </g>
      <path :d="area" class="fill-navy-4/15" />
      <path
        :d="line"
        class="stroke-navy-4"
        fill="none"
        stroke-width="2"
        stroke-linejoin="round"
        stroke-linecap="round"
      />
      <g v-if="hover !== null">
        <line
          :x1="x(hover)"
          :x2="x(hover)"
          :y1="PAD.top"
          :y2="y(0)"
          class="stroke-ink-3"
          stroke-width="1"
        />
        <circle
          :cx="x(hover)"
          :cy="y(points[hover] ?? 0)"
          r="4"
          class="fill-navy-4 stroke-white"
          stroke-width="2"
        />
      </g>
    </svg>
    <div
      v-if="tooltip"
      class="absolute top-0 -translate-x-1/2 pointer-events-none bg-navy-1 text-white rounded-lg px-2.5 py-1.5 text-xs whitespace-nowrap shadow"
      :style="{ left: `${tooltip.left}px` }"
    >
      <div class="text-white/60 text-[10px]">{{ tooltip.date }}</div>
      <div class="font-bold">{{ tooltip.value }}</div>
    </div>
  </div>
</template>
