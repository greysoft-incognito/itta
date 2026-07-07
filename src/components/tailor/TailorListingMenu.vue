<script setup lang="ts">
import { ref } from 'vue';
import TIcon from '@/components/tailor/icons/TIcon.vue';

// Ellipsis action menu for the tailor's own listings (catalog cards, design
// tiles, detail headers). Owns only the dropdown mechanics — the parent owns
// what each action DOES. Every click is stopped so the host card's
// tap-through to the detail page never fires from inside the menu.
interface Props {
  /** Flips the Archive item to Unarchive. */
  archived?: boolean;
  /** 'plain' sits on white surfaces; 'overlay' is a dark scrim circle for
   *  placement over imagery. */
  variant?: 'plain' | 'overlay';
}
withDefaults(defineProps<Props>(), { archived: false, variant: 'plain' });

const emit = defineEmits<{ edit: []; archive: []; unarchive: []; delete: [] }>();

const open = ref(false);

function pick(action: 'edit' | 'archive' | 'unarchive' | 'delete') {
  open.value = false;
  if (action === 'edit') emit('edit');
  else if (action === 'archive') emit('archive');
  else if (action === 'unarchive') emit('unarchive');
  else emit('delete');
}
</script>

<template>
  <div class="relative" @click.stop>
    <button
      type="button"
      :class="
        variant === 'overlay'
          ? 'w-8 h-8 rounded-full bg-tui-ink/60 text-white backdrop-blur-sm grid place-items-center'
          : 'w-8 h-8 rounded-lg grid place-items-center text-tui-body hover:bg-tui-panel transition-colors'
      "
      aria-label="Listing actions"
      aria-haspopup="menu"
      :aria-expanded="open"
      @click="open = !open"
    >
      <TIcon name="ellipsis" :size="18" />
    </button>

    <!-- Click-away layer. Fixed inside the page's stacking context (the
         app-stage transform makes body-teleported layers unreliable), so
         it covers the whole page surface below the panel. -->
    <div v-if="open" class="fixed inset-0 z-10" @click.stop="open = false" />

    <div
      v-if="open"
      class="absolute right-0 top-9 z-20 w-44 bg-white border border-tui-line rounded-xl py-1"
      style="box-shadow: 0 12px 32px rgba(15, 23, 42, 0.1)"
      role="menu"
    >
      <button
        type="button"
        role="menuitem"
        class="w-full h-10 px-3 flex items-center gap-2.5 text-sm leading-5 font-medium text-tui-ink hover:bg-tui-panel text-left transition-colors"
        @click="pick('edit')"
      >
        <TIcon name="pencil" :size="16" class="text-tui-body" />
        Edit
      </button>
      <button
        v-if="!archived"
        type="button"
        role="menuitem"
        class="w-full h-10 px-3 flex items-center gap-2.5 text-sm leading-5 font-medium text-tui-ink hover:bg-tui-panel text-left transition-colors"
        @click="pick('archive')"
      >
        <TIcon name="archive" :size="16" class="text-tui-body" />
        Archive
      </button>
      <button
        v-else
        type="button"
        role="menuitem"
        class="w-full h-10 px-3 flex items-center gap-2.5 text-sm leading-5 font-medium text-tui-ink hover:bg-tui-panel text-left transition-colors"
        @click="pick('unarchive')"
      >
        <TIcon name="archive" :size="16" class="text-tui-body" />
        Unarchive
      </button>
      <div class="h-px bg-tui-line my-1" />
      <button
        type="button"
        role="menuitem"
        class="w-full h-10 px-3 flex items-center gap-2.5 text-sm leading-5 font-medium text-tui-err hover:bg-tui-err/5 text-left transition-colors"
        @click="pick('delete')"
      >
        <TIcon name="trash" :size="16" />
        Delete
      </button>
    </div>
  </div>
</template>
