<script setup lang="ts">
// List of accounts linked to this Person. Tap any row to switch active account.
// Below: a CTA to link the other role if it's still available.
import { computed, ref } from 'vue';
import { useRouter, RouterLink } from 'vue-router';
import TopBar from '@/components/layout/TopBar.vue';
import AppAvatar from '@/components/ui/AppAvatar.vue';
import IconCheck from '@/components/icons/IconCheck.vue';
import IconChevronRight from '@/components/icons/IconChevronRight.vue';
import { useAuthStore } from '@/stores/auth';
import { useUiStore } from '@/stores/ui';
import { tierLabel } from '@/services/api/kyc';
import type { UserRole } from '@/types/domain';
import { toastUserError } from '@/utils/user-error';

const router = useRouter();
const auth = useAuthStore();
const ui = useUiStore();

const accounts = computed(() => auth.linkedAccounts);
const linkable = computed(() => auth.linkableRoles);

function roleLabel(role: UserRole) {
  if (role === 'tailor') return 'Tailor';
  if (role === 'seller') return 'Seller';
  return 'Client';
}
function roleSub(role: UserRole) {
  if (role === 'tailor') return 'Selling your craft';
  if (role === 'seller') return 'Stocking the marketplace';
  return 'Ordering custom pieces';
}
function avatarTone(role: UserRole): 'gold' | 'warm' | 'navy' {
  if (role === 'tailor') return 'gold';
  if (role === 'seller') return 'navy';
  return 'warm';
}

const switching = ref(false);

async function pick(id: string) {
  if (switching.value || id === auth.activeAccountId) return;
  // Await so role/session update before we navigate (otherwise: old context).
  switching.value = true;
  try {
    await auth.switchAccount(id);
    ui.toast(`Switched to ${roleLabel(auth.role ?? 'client')} account`, 'success');
    void router.replace(auth.dashboardPath());
  } catch (err) {
    toastUserError(ui, err, 'Could not switch account');
  } finally {
    switching.value = false;
  }
}
</script>

<template>
  <TopBar title="Linked accounts" back-fallback="/settings" />

  <p class="px-5 pt-4 pb-2 text-[12px] text-cui-body leading-relaxed">
    One Itta sign-in, multiple identities. Order custom outfits as a Client, sell your craft as a
    Tailor, stock the marketplace as a Seller. Switch any time.
  </p>

  <section
    :class="['bg-white border-y border-cui-line', switching && 'opacity-50 pointer-events-none']"
  >
    <button
      v-for="acc in accounts"
      :key="acc.id"
      type="button"
      class="w-full flex items-center gap-3 px-5 py-3.5 border-t border-cui-line first:border-t-0 hover:bg-cui-panel transition-colors text-left"
      @click="pick(acc.id)"
    >
      <AppAvatar
        :src="acc.user.avatarUrl"
        :name="acc.user.name"
        size="md"
        :tone="avatarTone(acc.role)"
      />
      <div class="min-w-0 flex-1">
        <div class="flex items-center gap-1.5">
          <span class="text-sm font-bold text-cui-ink truncate">{{ acc.user.name }}</span>
          <span
            v-if="acc.id === auth.primaryAccountId"
            class="text-[8.5px] font-bold bg-cui-panel text-cui-body px-1.5 py-0.5 rounded-md tracking-wider"
            >PRIMARY</span
          >
        </div>
        <div class="text-[11px] text-cui-mute mt-0.5">
          {{ roleLabel(acc.role) }} · {{ tierLabel(acc.kyc.tier) }}
          <span v-if="acc.kyc.status === 'verified'" class="text-cui-ok"> · verified</span>
          <span v-else-if="acc.kyc.status === 'pending'" class="text-cui-warn"> · pending</span>
        </div>
      </div>
      <IconCheck
        v-if="acc.id === auth.activeAccountId"
        :size="18"
        class="text-cui-accent flex-shrink-0"
      />
      <IconChevronRight v-else :size="14" class="text-cui-mute flex-shrink-0" />
    </button>
  </section>

  <section v-if="auth.isTailor || auth.isCuratorUser" class="mt-6 bg-white">
    <h2 class="px-5 text-[10px] font-bold text-cui-mute tracking-wider mb-2">DELEGATION</h2>
    <div class="bg-white border-y border-cui-line">
      <RouterLink
        to="/settings/accounts/managers"
        class="flex items-center gap-3 px-5 py-3.5 hover:bg-cui-panel transition-colors"
      >
        <span class="w-10 h-10 rounded-[14px] bg-cui-panel grid place-items-center flex-shrink-0">
          <svg
            viewBox="0 0 24 24"
            class="w-5 h-5 stroke-cui-accent fill-none"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" />
            <circle cx="9" cy="7" r="4" />
            <path d="M23 21v-2a4 4 0 00-3-3.87" />
            <path d="M16 3.13a4 4 0 010 7.75" />
          </svg>
        </span>
        <div class="min-w-0 flex-1">
          <div class="text-sm font-bold text-cui-ink">Managers</div>
          <div class="text-[11px] text-cui-mute mt-0.5">
            {{
              auth.isCuratorUser
                ? 'Your curation code + who you manage'
                : 'Let a curator manage this profile'
            }}
          </div>
        </div>
        <IconChevronRight :size="14" class="text-cui-mute" />
      </RouterLink>
    </div>
  </section>

  <section v-if="linkable.length" class="mt-6 bg-white">
    <h2 class="px-5 text-[10px] font-bold text-cui-mute tracking-wider mb-2">ADD AN ACCOUNT</h2>
    <div class="bg-white border-y border-cui-line">
      <RouterLink
        v-for="role in linkable"
        :key="role"
        :to="{ path: '/settings/accounts/link', query: { role } }"
        class="flex items-center gap-3 px-5 py-3.5 border-t border-cui-line first:border-t-0 hover:bg-cui-panel transition-colors"
      >
        <span class="w-10 h-10 rounded-[14px] bg-cui-panel grid place-items-center flex-shrink-0">
          <svg
            viewBox="0 0 24 24"
            class="w-5 h-5 stroke-cui-accent fill-none"
            stroke-width="2"
            stroke-linecap="round"
          >
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
        </span>
        <div class="min-w-0 flex-1">
          <div class="text-sm font-bold text-cui-ink">Become a {{ roleLabel(role) }}</div>
          <div class="text-[11px] text-cui-mute mt-0.5">{{ roleSub(role) }}</div>
        </div>
        <IconChevronRight :size="14" class="text-cui-mute" />
      </RouterLink>
    </div>
  </section>

  <p class="px-5 pt-6 pb-10 text-[11px] text-cui-mute leading-relaxed">
    Identity data (legal name, NIN, phone) is shared across your accounts. Account-specific profile
    fields (display name, specializations, ratings) stay separate per role.
  </p>
</template>
