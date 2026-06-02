<script setup lang="ts">
// Bottom-sheet invite prompt fired at peak moments (post tier-up,
// post 5★, post order-completed). Sits at the bottom, easy to dismiss.
import { useRouter } from 'vue-router';
import AppBottomSheet from '@/components/ui/AppBottomSheet.vue';
import AppButton from '@/components/ui/AppButton.vue';
import type { MomentPrompt } from '@/types/domain';

interface Props {
  prompt: MomentPrompt;
}
const props = defineProps<Props>();
const emit = defineEmits<{ dismiss: [id: string] }>();

const router = useRouter();

function close() {
  emit('dismiss', props.prompt.id);
}
function openInvite() {
  emit('dismiss', props.prompt.id);
  void router.push(props.prompt.ctaHref ?? '/invite');
}
</script>

<template>
  <AppBottomSheet
    :model-value="true"
    :title="prompt.title || 'Invite a friend'"
    :sub="prompt.body ?? 'Both of you earn coins when they place their first order.'"
    @update:model-value="(v: boolean) => v || close()"
  >
    <div class="grid gap-2.5 pb-2">
      <AppButton variant="gold" @click="openInvite">
        {{ prompt.ctaLabel ?? 'Invite via Fashion ID' }}
      </AppButton>
      <button
        type="button"
        class="text-xs font-bold text-ink-3 py-2 hover:text-ink-2"
        @click="close"
      >
        Not now
      </button>
    </div>
  </AppBottomSheet>
</template>
