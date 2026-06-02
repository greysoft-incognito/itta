<script setup lang="ts">
// Fixed bottom action bar — replaces the root bottom nav on nested pages
// that have a primary CTA. Handles safe-area insets, a top hairline, and a
// subtle gradient fade so content scrolling under it stays legible.
//
// Two API shapes:
//
//   Single button (default, most common):
//     <BottomActionBar label="Buy now" variant="gold" @click="..." />
//
//   Slot mode (multi-button rows, price strips, etc.):
//     <BottomActionBar>
//       <div class="flex gap-2">
//         <AppButton variant="ghost">Message</AppButton>
//         <AppButton variant="primary">Confirm</AppButton>
//       </div>
//     </BottomActionBar>

import AppButton from '@/components/ui/AppButton.vue';

interface Props {
  /** Single-button mode label. Ignored when default slot is used. */
  label?: string;
  variant?: 'primary' | 'gold' | 'ghost';
  disabled?: boolean;
  loading?: boolean;
}
withDefaults(defineProps<Props>(), {
  label: '',
  variant: 'gold',
  disabled: false,
  loading: false,
});
defineEmits<{ click: [] }>();
</script>

<template>
  <Teleport to="body">
    <!-- Gradient fade above the bar so content peeks subtly under. -->
    <div
      class="fixed left-0 right-0 z-40 pointer-events-none"
      style="bottom: max(64px, calc(env(safe-area-inset-bottom) + 64px)); height: 16px; background: linear-gradient(to top, rgba(255,255,255,1), rgba(255,255,255,0));"
    />
    <!-- Action surface -->
    <div
      class="fixed left-0 right-0 bottom-0 z-50 bg-white border-t border-line/50 px-5 pt-3"
      style="padding-bottom: max(0.875rem, env(safe-area-inset-bottom))"
    >
      <slot>
        <AppButton
          :variant="variant"
          :disabled="disabled"
          :loading="loading"
          @click="$emit('click')"
        >
          {{ label }}
        </AppButton>
      </slot>
    </div>
  </Teleport>
</template>
