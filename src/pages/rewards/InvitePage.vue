<script setup lang="ts">
// /rewards/invite, share your Fashion ID, watch pending → converted referrals
// land. Engine grants +50 coins pending on signup, +200 + XP on first paid
// order (conversion). Anti-fraud is server-side (see BACKEND_TODO.md).
import { computed } from 'vue';
import { useRequest } from '@/services/alova';
import TopBar from '@/components/layout/TopBar.vue';
import AppButton from '@/components/ui/AppButton.vue';
import AppEmptyState from '@/components/ui/AppEmptyState.vue';
import Icon from '@/components/icons/Icon.vue';
import { useAuthStore } from '@/stores/auth';
import { useUiStore } from '@/stores/ui';
import { referralsApi, type ReferralStats } from '@/services/api/referrals';
import { formatTimeAgo } from '@/utils/format';
import { buildFashionId } from '@/utils/fashion-id';
import { copyToClipboard } from '@/utils/clipboard';
import type { ReferralRecord } from '@/types/domain';

const auth = useAuthStore();
const ui = useUiStore();

// Each demo user gets a deterministic Fashion-ID derived from their numeric
// user-id suffix. Real users get a server-issued one (see BACKEND_TODO.md).
const myFashionId = computed(() => {
  const idStr = auth.user?.id ?? 'me';
  const digits = idStr.replace(/\D/g, '').slice(-4).padStart(4, '7');
  return buildFashionId('U', digits);
});

// Bounded "Your invites" summary list (Pattern S) — the full history isn't a
// primary infinite-scroll surface here, just a recent snapshot beside the stats.
const { data: listRes } = useRequest(
  () => referralsApi.list(auth.user?.id ?? '', { perPage: 20 }),
  { immediate: !!auth.user },
);
const records = computed<ReferralRecord[]>(() => listRes.value?.data ?? []);

// Stats are a separate, non-paginated endpoint.
const { data: stats } = useRequest(() => referralsApi.stats(auth.user?.id ?? ''), {
  immediate: !!auth.user,
  initialData: { pending: 0, converted: 0, coinsEarned: 0 } as ReferralStats,
});

async function copyCode() {
  const ok = await copyToClipboard(myFashionId.value);
  ui.toast(ok ? 'Fashion ID copied' : 'Long-press the ID to copy', ok ? 'success' : 'info');
}

async function shareNative() {
  const text = `Join me on Itta, sew with the best creators. Use my code ${myFashionId.value} when you sign up.`;
  const url = `https://itta.com/join?ref=${myFashionId.value}`;
  if (navigator.share) {
    try {
      await navigator.share({ title: 'Itta', text, url });
    } catch {
      // user cancelled, ignore
    }
  } else {
    const ok = await copyToClipboard(`${text}\n${url}`);
    ui.toast(
      ok ? 'Invite copied to clipboard' : 'Long-press to copy the invite manually',
      ok ? 'success' : 'info',
    );
  }
}
</script>

<template>
  <TopBar title="Invite a friend" back-fallback="/rewards" />

  <!-- Pitch + ID share -->
  <section class="px-5 pt-3 pb-2 bg-white">
    <div
      class="bg-gradient-to-br from-gold/15 to-coral-light border border-gold/30 rounded-card p-5 text-center"
    >
      <div class="grid place-items-center mb-2 text-gold-dark">
        <Icon name="party" :size="36" />
      </div>
      <h2 class="font-display text-lg font-bold text-ink-1">Earn coins together</h2>
      <p class="text-[12px] text-ink-2 mt-1.5 leading-relaxed">
        Share your Fashion ID. When they sign up you get
        <b class="text-gold-dark">+50 coins</b>; when they place their first paid order you both
        earn <b class="text-gold-dark">+200 coins</b>.
      </p>
      <button
        type="button"
        class="mt-4 inline-flex items-center gap-2 bg-white border-2 border-gold rounded-full px-4 py-2 hover:bg-gold-light transition-colors"
        @click="copyCode"
      >
        <span class="font-display text-lg font-bold text-navy-1 tabular-nums">
          {{ myFashionId }}
        </span>
        <svg
          viewBox="0 0 24 24"
          class="w-4 h-4 stroke-ink-3 fill-none"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
          <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" />
        </svg>
      </button>
    </div>
    <AppButton variant="gold" class="mt-3" @click="shareNative"> Share invite </AppButton>
  </section>

  <!-- Stats strip -->
  <section class="px-5 mt-2 grid grid-cols-3 gap-2 bg-white">
    <div class="bg-white border border-line rounded-card p-3 text-center">
      <div class="text-lg font-bold text-navy-1 font-display tabular-nums">
        {{ stats.pending }}
      </div>
      <div class="text-[9px] font-bold text-ink-3 tracking-wider">PENDING</div>
    </div>
    <div class="bg-white border border-line rounded-card p-3 text-center">
      <div class="text-lg font-bold text-teal font-display tabular-nums">
        {{ stats.converted }}
      </div>
      <div class="text-[9px] font-bold text-ink-3 tracking-wider">CONVERTED</div>
    </div>
    <div class="bg-gold-light border border-gold/40 rounded-card p-3 text-center">
      <div class="text-lg font-bold text-gold-dark font-display tabular-nums">
        {{ stats.coinsEarned }}
      </div>
      <div class="text-[9px] font-bold text-gold-dark tracking-wider">COINS EARNED</div>
    </div>
  </section>

  <!-- List -->
  <section class="px-5 pt-5 pb-10 bg-white">
    <div class="text-[10px] font-bold text-ink-3 tracking-wider mb-2">YOUR INVITES</div>
    <AppEmptyState
      v-if="!records.length"
      icon="inbox"
      title="No invites yet"
      body="Share your Fashion ID with friends to get started."
    />
    <div v-else class="grid gap-2">
      <article
        v-for="r in records"
        :key="r.id"
        class="bg-white border border-line rounded-card p-3.5 flex items-center gap-3"
      >
        <span
          :class="[
            'w-9 h-9 rounded-[12px] grid place-items-center flex-shrink-0 text-base',
            r.status === 'converted' && 'bg-teal-light text-teal',
            r.status === 'pending' && 'bg-gold-light text-gold-dark',
            r.status === 'expired' && 'bg-warm text-ink-3',
          ]"
        >
          {{ r.status === 'converted' ? '✓' : '⌛' }}
        </span>
        <div class="flex-1 min-w-0">
          <div class="text-sm font-bold text-ink-1 truncate">
            {{ r.referreeName ?? 'Invite sent' }}
          </div>
          <div class="text-[11px] text-ink-3">
            {{ r.code }} ·
            <template v-if="r.status === 'converted'">
              Converted {{ formatTimeAgo(r.convertedAt ?? r.createdAt) }}
            </template>
            <template v-else-if="r.signupAt"> Signed up {{ formatTimeAgo(r.signupAt) }} </template>
            <template v-else> Sent {{ formatTimeAgo(r.createdAt) }} </template>
          </div>
        </div>
        <div class="text-right flex-shrink-0">
          <div class="text-sm font-bold text-gold-dark font-display tabular-nums">
            +{{ r.coinsAwarded }}
          </div>
          <div class="text-[9px] font-bold text-ink-3">coins</div>
        </div>
      </article>
    </div>

    <p class="text-[11px] text-ink-3 leading-relaxed mt-6">
      Anti-fraud is enforced by the server, self-referral, duplicate device, and weekly invite caps
      don't count. Coins arrive in your balance after your friend's first paid order ships.
    </p>
  </section>
</template>
