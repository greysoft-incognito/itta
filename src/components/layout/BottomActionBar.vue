<script setup lang="ts">
// Fixed bottom action bar, replaces the root bottom nav on nested pages
// that have a primary CTA. White surface, hairline top border, safe-area
// padding. Default-mode button is *compact + pill-bordered* (not a filled
// wide block) so the bar feels lighter and more refined.
//
// Two API shapes:
//
//   Single button (default, most common):
//     <BottomActionBar label="Buy now" variant="gold" @click="..." />
//
//   Slot mode (multi-button rows, price strips, etc.):
//     <BottomActionBar>
//       <div class="flex gap-2 justify-center">
//         <button class="pill-btn pill-btn-ghost">Message</button>
//         <button class="pill-btn pill-btn-primary">Confirm</button>
//       </div>
//     </BottomActionBar>

import { computed, onActivated, onDeactivated, onMounted, ref } from 'vue';

interface Props {
  /** Single-button mode label. Ignored when default slot is used. */
  label?: string;
  variant?: 'primary' | 'gold' | 'ghost';
  disabled?: boolean;
  loading?: boolean;
  /**
   * Render inline (no `<Teleport to="body">`). Defaults to `true` and
   * really should stay that way: Teleport + KeepAlive has a known
   * lifecycle quirk in Vue 3 where the teleported DOM lingers in the
   * body after the host page is deactivated — that's the bug where a
   * product-detail CTA stayed visible on the marketplace browse page
   * after navigating back. `position: fixed` already anchors the bar
   * to the viewport, so we don't gain anything from the teleport.
   * Set `inline={false}` only if you have a transformed ancestor that
   * breaks the fixed positioning.
   */
  inline?: boolean;
}
const props = withDefaults(defineProps<Props>(), {
  label: '',
  variant: 'gold',
  disabled: false,
  loading: false,
  inline: true,
});
defineEmits<{ click: [] }>();

// Belt-and-braces: with `inline: true` the bar's DOM is part of the
// host page tree and disappears naturally when KeepAlive deactivates
// the host. The isActive ref + v-if are kept as a fallback for the
// rare callers that explicitly pass `inline={false}` — the same
// teleport-lifecycle issue would resurface there.
const isActive = ref(true);
onMounted(() => {
  isActive.value = true;
});
onActivated(() => {
  isActive.value = true;
});
onDeactivated(() => {
  isActive.value = false;
});

const variantClass = computed(() => {
  switch (props.variant) {
    case 'primary':
      return 'border-navy-1 text-navy-1 hover:bg-navy-1 hover:text-white';
    case 'gold':
      return 'border-gold text-gold-dark hover:bg-gold hover:text-navy-1';
    case 'ghost':
    default:
      return 'border-line text-ink-2 hover:border-ink-2 hover:text-ink-1';
  }
});
</script>

<template>
  <Teleport to="body" :disabled="inline">
    <!-- Action surface, white, thin top hairline, content centred.
         Wrapped in v-if so the body-teleported markup unmounts when
         the host page is deactivated by KeepAlive — otherwise the bar
         hangs around on whatever surface the user navigated to next. -->
    <div
      v-if="isActive"
      class="fixed left-0 right-0 bottom-0 z-50 bg-white border-t border-line/50 px-5 pt-3 flex justify-center"
      style="padding-bottom: max(0.875rem, env(safe-area-inset-bottom))"
    >
      <slot>
        <button
          type="button"
          :disabled="disabled || loading"
          :class="[
            'inline-flex items-center justify-center gap-2 px-7 py-2.5 rounded-full border-[1.5px] text-sm font-bold transition-colors',
            'disabled:opacity-50 disabled:cursor-not-allowed',
            variantClass,
          ]"
          @click="$emit('click')"
        >
          <span
            v-if="loading"
            class="w-4 h-4 rounded-full border-2 border-current border-t-transparent animate-spin"
          />
          {{ label }}
        </button>
      </slot>
    </div>
  </Teleport>
</template>
