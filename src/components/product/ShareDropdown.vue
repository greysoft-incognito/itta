<script setup lang="ts">
// Small drop-down menu that anchors below a share icon. Two actions:
// copy the Fashion ID, copy the direct link. Closes on outside-click / Esc.
//
// Usage:
//   <ShareDropdown :fashion-id="design.fashionId" />
//
// Renders the share icon button itself; the menu opens on click. Parent only
// needs to pass the fashionId, the URL is derived from window.location.

import { onBeforeUnmount, onMounted, ref } from 'vue';
import IconShare from '@/components/icons/IconShare.vue';
import IconCopy from '@/components/icons/IconCopy.vue';
import IconLink from '@/components/icons/IconLink.vue';
import { useUiStore } from '@/stores/ui';
import { copyToClipboard } from '@/utils/clipboard';

interface Props {
  fashionId: string;
  /** Override the link copied; defaults to the /id/:fashionId deep link,
   *  which resolves the code server-side and survives route refactors. */
  href?: string;
  /** Visual tone of the trigger button (matches scroll-faded headers). */
  buttonTone?: 'chip' | 'plain';
}
const props = withDefaults(defineProps<Props>(), {
  buttonTone: 'chip',
  href: '',
});

const ui = useUiStore();
const open = ref(false);
const rootEl = ref<HTMLElement | null>(null);

function toggle(e: Event) {
  e.stopPropagation();
  open.value = !open.value;
}
function close() {
  open.value = false;
}
function onDocClick(e: MouseEvent) {
  if (!open.value) return;
  if (rootEl.value && !rootEl.value.contains(e.target as Node)) close();
}
function onKey(e: KeyboardEvent) {
  if (e.key === 'Escape') close();
}

onMounted(() => {
  document.addEventListener('click', onDocClick);
  document.addEventListener('keydown', onKey);
});
onBeforeUnmount(() => {
  document.removeEventListener('click', onDocClick);
  document.removeEventListener('keydown', onKey);
});

async function copyText(text: string, label: string) {
  const ok = await copyToClipboard(text);
  ui.toast(
    ok ? `${label} copied` : 'Copy failed, long-press to copy manually',
    ok ? 'success' : 'info',
  );
  close();
}
function copyId() {
  void copyText(props.fashionId, 'Fashion ID');
}
function copyLink() {
  const url =
    props.href ||
    (typeof window !== 'undefined' ? `${window.location.origin}/id/${props.fashionId}` : '');
  if (!url) {
    ui.toast('No link to copy', 'info');
    return;
  }
  void copyText(url, 'Link');
}
</script>

<template>
  <div ref="rootEl" class="relative">
    <button
      type="button"
      :class="[
        'w-9 h-9 rounded-full grid place-items-center transition-colors',
        buttonTone === 'chip'
          ? 'bg-white/85 backdrop-blur-md shadow-card hover:bg-white text-cui-ink'
          : 'bg-cui-panel hover:bg-cui-line/60 text-cui-ink',
      ]"
      aria-label="Share"
      :aria-expanded="open"
      @click="toggle"
    >
      <IconShare :size="16" />
    </button>

    <!-- Dropdown menu -->
    <Transition
      enter-active-class="transition duration-150 ease-out"
      enter-from-class="opacity-0 -translate-y-1"
      enter-to-class="opacity-100 translate-y-0"
      leave-active-class="transition duration-100 ease-in"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div
        v-if="open"
        class="absolute right-0 top-full mt-2 w-48 bg-white border border-cui-line rounded-card shadow-lift overflow-hidden z-40"
      >
        <button
          type="button"
          class="w-full flex items-center gap-3 px-3.5 py-2.5 text-left hover:bg-cui-panel transition-colors"
          @click="copyId"
        >
          <IconCopy :size="15" class="text-cui-mute" />
          <div class="min-w-0">
            <div class="text-[13px] font-bold text-cui-ink">Copy ID</div>
            <div class="text-[10px] text-cui-mute truncate">{{ fashionId }}</div>
          </div>
        </button>
        <button
          type="button"
          class="w-full flex items-center gap-3 px-3.5 py-2.5 text-left border-t border-cui-line hover:bg-cui-panel transition-colors"
          @click="copyLink"
        >
          <IconLink :size="15" class="text-cui-mute" />
          <div class="min-w-0">
            <div class="text-[13px] font-bold text-cui-ink">Copy link</div>
            <div class="text-[10px] text-cui-mute">Direct URL to this item</div>
          </div>
        </button>
      </div>
    </Transition>
  </div>
</template>
