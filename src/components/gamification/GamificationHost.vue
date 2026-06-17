<script setup lang="ts">
// Single host that consumes the gamification moment-queue and renders the
// matching surface (modal, sheet, banner). Lives next to AppToastHost +
// CoinBurstHost in App.vue.
import { computed } from 'vue';
import { useGamificationStore } from '@/stores/gamification';
import TierUpModal from '@/components/gamification/TierUpModal.vue';
import StreakSaveModal from '@/components/gamification/StreakSaveModal.vue';
import RewardReadyNudge from '@/components/gamification/RewardReadyNudge.vue';
import InvitePromptSheet from '@/components/gamification/InvitePromptSheet.vue';

const game = useGamificationStore();
const moment = computed(() => game.activeMoment);

function dismiss(id: string) {
  void game.dismissMoment(id);
}
</script>

<template>
  <template v-if="moment">
    <TierUpModal
      v-if="moment.kind === 'tier-up'"
      :prompt="moment"
      :tier="game.tierDef"
      @dismiss="dismiss"
    />
    <StreakSaveModal
      v-else-if="moment.kind === 'streak-save'"
      :prompt="moment"
      @dismiss="dismiss"
    />
    <RewardReadyNudge
      v-else-if="moment.kind === 'reward-ready'"
      :prompt="moment"
      @dismiss="dismiss"
    />
    <InvitePromptSheet
      v-else-if="moment.kind === 'invite-prompt'"
      :prompt="moment"
      @dismiss="dismiss"
    />
  </template>
</template>
