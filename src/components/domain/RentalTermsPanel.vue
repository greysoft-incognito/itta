<script setup lang="ts">
// Renders the rental T&C content + required-acceptance checkboxes.
// Designed to live INSIDE a step of the booking flow rather than as a
// popup sheet, the multi-step modal already owns the chrome.
//
// Substitutes a `{{deposit}}` placeholder in both the body text and
// every required clause with the actual ₦ amount of *this* booking so
// the copy reads correctly without per-item rewrites of the terms doc.
//
// Acceptance state is exposed via `v-model:accepted`, `true` only
// when every required clause is ticked. The parent gates its
// "Continue" button on this value.

import { computed, ref, watch } from 'vue';
import { formatNaira } from '@/utils/format';
import type { RentalTerms } from '@/types/domain';

interface Props {
  terms: RentalTerms;
  /** The booking's deposit amount; substituted into the copy. */
  deposit: number;
  /** v-model:accepted */
  accepted: boolean;
}
const props = defineProps<Props>();
const emit = defineEmits<{ 'update:accepted': [v: boolean] }>();

function substitute(text: string): string {
  return text.replace(/\{\{deposit\}\}/g, formatNaira(props.deposit));
}

const renderedContent = computed(() => substitute(props.terms.content));
const renderedRequired = computed(() =>
  props.terms.required.map((r) => ({ ...r, label: substitute(r.label) })),
);

// Per-checkbox local state, keyed by clause id. Reset when terms change.
const ticked = ref<Record<string, boolean>>({});
watch(
  () => props.terms.version,
  () => {
    ticked.value = {};
    emit('update:accepted', false);
  },
  { immediate: true },
);

function toggle(id: string) {
  ticked.value = { ...ticked.value, [id]: !ticked.value[id] };
  const allTicked = props.terms.required.every((r) => ticked.value[r.id]);
  emit('update:accepted', allTicked);
}
</script>

<template>
  <div class="grid gap-4">
    <!-- T&C body. Scrollable on its own so the panel doesn't push the
         step's footer (Continue button) off-screen on small viewports.
         `whitespace-pre-line` preserves the source-doc paragraph breaks
         without needing markdown rendering. -->
    <div class="bg-cui-panel border border-cui-line rounded-card p-4 max-h-[44vh] overflow-y-auto">
      <p class="text-xs text-cui-body leading-relaxed whitespace-pre-line">
        {{ renderedContent }}
      </p>
      <div class="text-xs text-cui-mute mt-3 pt-3 border-t border-cui-line">
        Version {{ terms.version }} · published
        {{
          new Date(terms.publishedAt).toLocaleDateString('en-NG', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
          })
        }}
      </div>
    </div>

    <!-- Required clauses. Each tap toggles the checkbox; the parent's
         Continue button stays disabled until every one is ticked. -->
    <div class="grid gap-2.5">
      <label
        v-for="clause in renderedRequired"
        :key="clause.id"
        class="flex items-start gap-2.5 cursor-pointer select-none px-1 py-1.5"
        @click.prevent="toggle(clause.id)"
      >
        <span
          :class="[
            'shrink-0 mt-0.5 w-5 h-5 rounded-md border grid place-items-center transition-colors',
            ticked[clause.id]
              ? 'bg-cui-accent border-cui-accent text-white'
              : 'bg-white border-cui-line',
          ]"
          :aria-checked="!!ticked[clause.id]"
          role="checkbox"
        >
          <svg
            v-if="ticked[clause.id]"
            viewBox="0 0 24 24"
            class="w-3 h-3 fill-none stroke-current"
            stroke-width="3"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <polyline points="5 12 10 17 19 8" />
          </svg>
        </span>
        <span class="text-sm text-cui-ink leading-snug">{{ clause.label }}</span>
      </label>
    </div>
  </div>
</template>
