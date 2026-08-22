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

import { computed, onActivated, onBeforeUnmount, onDeactivated, onMounted, ref } from 'vue';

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
   * body after the host page is deactivated, that's the bug where a
   * product-detail CTA stayed visible on the marketplace browse page
   * after navigating back.
   *
   * Inline only works while NO ancestor establishes a containing block
   * for fixed descendants. `.app-stage` in App.vue used to carry
   * `will-change: transform`, which does exactly that — and it silently
   * re-anchored this bar to the bottom of the DOCUMENT, so every CTA on
   * every detail page sat below the fold until the user scrolled the
   * whole page (fixed 2026-08-21; see the note in App.vue's <style>).
   * Keep that element free of transform/will-change/filter/contain.
   * Set `inline={false}` only if some other transformed ancestor
   * genuinely breaks the fixed positioning.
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
// the host. For `inline={false}` (teleported) callers the reactive
// v-if alone is NOT enough: removing the teleported node depends on
// the *deactivating* component's re-render getting patched into the
// stowed tree, exactly the update Vue can skip in the KeepAlive +
// Teleport race during a route swap, which left an orphaned bar
// hanging over the next page until reload. So visibility is ALSO
// enforced imperatively on the real DOM node: a synchronous
// style.display write in the lifecycle hooks can't be skipped by the
// render scheduler, whatever it decides about the vnode patch.
const isActive = ref(true);
const rootEl = ref<HTMLElement | null>(null);
function setShown(shown: boolean) {
  isActive.value = shown;
  if (rootEl.value) rootEl.value.style.display = shown ? '' : 'none';
}
onMounted(() => setShown(true));
onActivated(() => setShown(true));
onDeactivated(() => setShown(false));
onBeforeUnmount(() => {
  // Covers the KeepAlive `:max` eviction path too, a cached page can be
  // unmounted while deactivated, without a fresh deactivation cycle.
  if (rootEl.value) rootEl.value.style.display = 'none';
});

// Variant names are the caller-facing API (unchanged); the paint maps to
// the itta system: gold (default CTA) → accent, primary → ink, ghost → line.
const variantClass = computed(() => {
  switch (props.variant) {
    case 'primary':
      return 'border-cui-ink text-cui-ink hover:bg-cui-ink hover:text-white';
    case 'gold':
      return 'border-cui-accent text-cui-accent hover:bg-cui-accent hover:text-white';
    case 'ghost':
    default:
      return 'border-cui-line text-cui-body hover:border-cui-slate hover:text-cui-ink';
  }
});
</script>

<template>
  <Teleport to="body" :disabled="inline">
    <!-- Action surface, white, thin top hairline, content centred.
         Wrapped in v-if so the body-teleported markup unmounts when
         the host page is deactivated by KeepAlive, otherwise the bar
         hangs around on whatever surface the user navigated to next. -->
    <div
      v-if="isActive"
      ref="rootEl"
      class="fixed left-0 right-0 bottom-0 z-50 bg-white border-t border-cui-line px-5 pt-3 flex justify-center"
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
