<script setup lang="ts">
// Owner action sheet for a sew request, opened from the ellipsis (kebab)
// button in the post header. Actions are state-aware: which items show
// up depends on whether the post is open, closed-but-not-awarded, or
// has an accepted bid backing an active order. Destructive actions
// (close, delete) surface a warning that names the bid count so the
// owner can't accidentally torpedo every active bid.
import { computed } from 'vue';
import AppBottomSheet from '@/components/ui/AppBottomSheet.vue';

export type SewPostActionsState = 'open' | 'closed' | 'awarded';

export type SewPostAction = 'close' | 'reopen' | 'delete' | 'view-order';

interface Props {
  modelValue: boolean;
  state: SewPostActionsState;
  /** Number of bids currently on the post. Drives the destructive-
   *  action warning copy ("X tailors have bid"). */
  bidCount: number;
}
const props = defineProps<Props>();

const emit = defineEmits<{
  (e: 'update:modelValue', open: boolean): void;
  (e: 'action', action: SewPostAction): void;
}>();

function close() {
  emit('update:modelValue', false);
}

function trigger(action: SewPostAction) {
  emit('action', action);
  close();
}

// Action availability matrix per state. Returns the list of actions
// the sheet should render, in the order they should appear.
const visibleActions = computed<SewPostAction[]>(() => {
  switch (props.state) {
    case 'open':
      return ['close', 'delete'];
    case 'closed':
      // Reopen is best-effort; backend may not support it yet — handle
      // the 404 / 405 at the caller and toast a "coming soon".
      return ['reopen', 'delete'];
    case 'awarded':
      // A job has been awarded. Don't allow destructive actions; the
      // order is the source of truth from here.
      return ['view-order'];
    default:
      return [];
  }
});

// Warning copy. Shown above the destructive actions when there are
// live bids that would be killed by the action.
const destructiveWarning = computed(() => {
  if (props.state === 'awarded') return null;
  if (props.bidCount <= 0) return null;
  return `${props.bidCount} tailor${props.bidCount === 1 ? '' : 's'} ${
    props.bidCount === 1 ? 'has' : 'have'
  } bid on this request. Closing or deleting will dismiss every active bid.`;
});
</script>

<template>
  <AppBottomSheet
    :model-value="modelValue"
    title="Request actions"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <div class="grid gap-2 pb-2">
      <div
        v-if="destructiveWarning"
        class="bg-cui-err/5 border border-cui-err/30 rounded-btn px-4 py-3 text-xs text-cui-err leading-relaxed"
      >
        {{ destructiveWarning }}
      </div>

      <button
        v-if="visibleActions.includes('view-order')"
        type="button"
        class="flex items-center gap-3 px-4 py-3.5 rounded-btn bg-cui-panel hover:bg-cui-line/60 transition-colors text-left"
        @click="trigger('view-order')"
      >
        <span class="w-9 h-9 rounded-full bg-cui-ink text-white grid place-items-center shrink-0">
          <svg
            viewBox="0 0 24 24"
            class="w-4 h-4 fill-none stroke-current"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <rect x="3" y="3" width="18" height="18" rx="2" />
            <path d="M3 9h18M9 21V9" />
          </svg>
        </span>
        <span class="flex-1 min-w-0">
          <span class="block text-sm font-bold text-cui-ink">View order</span>
          <span class="block text-xs text-cui-mute mt-0.5">
            This request has been awarded. Track the order from here.
          </span>
        </span>
      </button>

      <button
        v-if="visibleActions.includes('close')"
        type="button"
        class="flex items-center gap-3 px-4 py-3.5 rounded-btn bg-cui-panel hover:bg-cui-line/60 transition-colors text-left"
        @click="trigger('close')"
      >
        <span class="w-9 h-9 rounded-full bg-cui-ink text-white grid place-items-center shrink-0">
          <svg
            viewBox="0 0 24 24"
            class="w-4 h-4 fill-none stroke-current"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <rect x="3" y="11" width="18" height="11" rx="2" />
            <path d="M7 11V7a5 5 0 0110 0v4" />
          </svg>
        </span>
        <span class="flex-1 min-w-0">
          <span class="block text-sm font-bold text-cui-ink">Close to bids</span>
          <span class="block text-xs text-cui-mute mt-0.5">
            Stop accepting new bids. The post stays visible.
          </span>
        </span>
      </button>

      <button
        v-if="visibleActions.includes('reopen')"
        type="button"
        class="flex items-center gap-3 px-4 py-3.5 rounded-btn bg-cui-panel hover:bg-cui-line/60 transition-colors text-left"
        @click="trigger('reopen')"
      >
        <span class="w-9 h-9 rounded-full bg-cui-ok text-white grid place-items-center shrink-0">
          <svg
            viewBox="0 0 24 24"
            class="w-4 h-4 fill-none stroke-current"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <rect x="3" y="11" width="18" height="11" rx="2" />
            <path d="M7 11V7a5 5 0 0110 0" />
          </svg>
        </span>
        <span class="flex-1 min-w-0">
          <span class="block text-sm font-bold text-cui-ink">Reopen for bids</span>
          <span class="block text-xs text-cui-mute mt-0.5">
            Tailors can bid again.
          </span>
        </span>
      </button>

      <button
        v-if="visibleActions.includes('delete')"
        type="button"
        class="flex items-center gap-3 px-4 py-3.5 rounded-btn hover:bg-cui-err/5 transition-colors text-left"
        @click="trigger('delete')"
      >
        <span class="w-9 h-9 rounded-full bg-cui-err/10 text-cui-err grid place-items-center shrink-0">
          <svg
            viewBox="0 0 24 24"
            class="w-4 h-4 fill-none stroke-current"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <polyline points="3 6 5 6 21 6" />
            <path d="M19 6l-2 14a2 2 0 01-2 2H9a2 2 0 01-2-2L5 6" />
            <path d="M10 11v6M14 11v6" />
          </svg>
        </span>
        <span class="flex-1 min-w-0">
          <span class="block text-sm font-bold text-cui-err">Delete request</span>
          <span class="block text-xs text-cui-mute mt-0.5">
            Removes the post for good. Can't be undone.
          </span>
        </span>
      </button>
    </div>
  </AppBottomSheet>
</template>
