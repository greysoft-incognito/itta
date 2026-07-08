<script setup lang="ts">
// Spend confirmation sheet. Shows the item, the cost, the resulting balance,
// and confirms or cancels.
import { computed } from 'vue';
import AppBottomSheet from '@/components/ui/AppBottomSheet.vue';
import AppButton from '@/components/ui/AppButton.vue';
import Icon from '@/components/icons/Icon.vue';
import { useGamificationStore } from '@/stores/gamification';
import type { StoreItem } from '@/data/store-catalog';

interface Props {
  modelValue: boolean;
  item: StoreItem | null;
}
const props = defineProps<Props>();
const emit = defineEmits<{
  'update:modelValue': [v: boolean];
  confirm: [item: StoreItem];
}>();

const game = useGamificationStore();
const canAfford = computed(() => (props.item ? game.coins >= props.item.price : false));
const balanceAfter = computed(() => (props.item ? game.coins - props.item.price : game.coins));
const owned = computed(() =>
  props.item ? (game.profile?.inventory.ownedCosmetics.includes(props.item.id) ?? false) : false,
);

function close() {
  emit('update:modelValue', false);
}
function confirm() {
  if (!props.item || !canAfford.value || owned.value) return;
  emit('confirm', props.item);
}
</script>

<template>
  <AppBottomSheet
    :model-value="modelValue"
    :title="item?.name ?? 'Confirm purchase'"
    :sub="item?.description ?? ''"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <div v-if="item" class="grid gap-3 pb-2">
      <div class="flex items-center gap-4 bg-cui-panel border border-cui-line rounded-card p-4">
        <span class="w-10 h-10 grid place-items-center text-cui-accent shrink-0">
          <Icon :name="item.icon" :size="28" />
        </span>
        <div class="flex-1 min-w-0">
          <div class="text-xs font-medium text-cui-mute tracking-wide">COST</div>
          <div class="text-2xl font-bold text-cui-ink font-display">
            {{ item.price }}
            <span class="text-base text-cui-accent-deep ml-0.5">coins</span>
          </div>
        </div>
      </div>

      <div class="bg-white border border-cui-line rounded-card p-3.5 grid gap-1.5 text-xs">
        <div class="flex justify-between text-cui-body">
          <span>Current balance</span>
          <span class="font-bold text-cui-ink tabular-nums">{{ game.coins }} c</span>
        </div>
        <div class="flex justify-between text-cui-body">
          <span>After purchase</span>
          <span :class="['font-bold tabular-nums', canAfford ? 'text-cui-ok' : 'text-cui-err']">
            {{ canAfford ? balanceAfter : 'Not enough' }} {{ canAfford ? 'c' : '' }}
          </span>
        </div>
      </div>

      <div v-if="owned" class="text-xs text-cui-mute text-center">You already own this.</div>

      <AppButton variant="gold" :disabled="!canAfford || owned" @click="confirm">
        {{ owned ? 'Owned' : canAfford ? `Spend ${item.price} coins` : 'Not enough coins' }}
      </AppButton>
      <button
        type="button"
        class="text-xs font-bold text-cui-mute py-2 hover:text-cui-body"
        @click="close"
      >
        Cancel
      </button>
    </div>
  </AppBottomSheet>
</template>
