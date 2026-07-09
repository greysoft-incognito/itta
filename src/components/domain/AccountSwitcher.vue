<script setup lang="ts">
// Inline trigger that opens an account-switch sheet. Designed to sit next to
// the user name in profile heroes, not in the header. A small swap icon hints
// that the name is tappable; the sheet lists linked accounts + a link CTA.
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import AppAvatar from '@/components/ui/AppAvatar.vue';
import AppBottomSheet from '@/components/ui/AppBottomSheet.vue';
import IconCheck from '@/components/icons/IconCheck.vue';
import IconChevronRight from '@/components/icons/IconChevronRight.vue';
import { useAuthStore } from '@/stores/auth';
import { useUiStore } from '@/stores/ui';
import type { UserRole } from '@/types/domain';
import { toastUserError } from '@/utils/user-error';

interface Props {
  /** Icon colour. 'light' for navy heroes (white icon), 'dark' for light bgs. */
  tone?: 'light' | 'dark';
  /** Icon size in px. */
  size?: number;
}
withDefaults(defineProps<Props>(), { tone: 'light', size: 16 });

const auth = useAuthStore();
const router = useRouter();
const ui = useUiStore();
const open = ref(false);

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
function accountSub(acc: { role: UserRole; managed?: boolean; ownerName?: string }) {
  if (!acc.managed) return roleSub(acc.role);
  return acc.ownerName ? `Managed · ${acc.ownerName}` : 'Managed';
}
function avatarTone(role: UserRole): 'gold' | 'warm' | 'navy' {
  if (role === 'tailor') return 'gold';
  if (role === 'seller') return 'navy';
  return 'warm';
}

const switching = ref(false);

async function pick(id: string) {
  if (switching.value) return;
  if (id === auth.activeAccountId) {
    open.value = false;
    return;
  }
  // Await the switch so role/session are updated before we toast + navigate;
  // otherwise we'd route into the OLD role's dashboard and need a refresh.
  switching.value = true;
  try {
    await auth.switchAccount(id);
    open.value = false;
    ui.toast(`Switched to ${roleLabel(auth.role ?? 'client')} account`, 'success');
    void router.replace(auth.dashboardPath());
  } catch (err) {
    toastUserError(ui, err, 'Could not switch account');
  } finally {
    switching.value = false;
  }
}

function goLink(role: UserRole) {
  open.value = false;
  void router.push({ path: '/settings/accounts/link', query: { role } });
}
</script>

<template>
  <button
    v-if="auth.authUser"
    type="button"
    :class="[
      'inline-flex items-center justify-center rounded-full transition-colors',
      tone === 'light'
        ? 'text-white/80 hover:text-white hover:bg-white/10'
        : 'text-cui-mute hover:text-cui-ink hover:bg-cui-panel',
    ]"
    :style="{ width: `${size + 8}px`, height: `${size + 8}px` }"
    aria-label="Switch account"
    @click="open = true"
  >
    <svg
      viewBox="0 0 24 24"
      :width="size"
      :height="size"
      class="stroke-current fill-none"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
    >
      <polyline points="17 1 21 5 17 9" />
      <path d="M3 11V9a4 4 0 014-4h14" />
      <polyline points="7 23 3 19 7 15" />
      <path d="M21 13v2a4 4 0 01-4 4H3" />
    </svg>
  </button>

  <AppBottomSheet v-model="open" title="Switch account" sub="One identity per role">
    <ul :class="['grid gap-2', switching && 'opacity-50 pointer-events-none']">
      <li v-for="acc in accounts" :key="acc.id">
        <button
          type="button"
          :class="[
            'w-full flex items-center gap-3 px-4 py-3 rounded-card border transition-colors text-left',
            acc.id === auth.activeAccountId
              ? 'border-cui-accent bg-cui-accent/5'
              : 'border-cui-line hover:bg-cui-panel',
          ]"
          @click="pick(acc.id)"
        >
          <AppAvatar
            :src="acc.user.avatarUrl"
            :name="acc.user.name"
            size="md"
            :tone="avatarTone(acc.role)"
          />
          <div class="min-w-0 flex-1">
            <div class="text-sm font-bold text-cui-ink truncate">{{ acc.user.name }}</div>
            <div class="text-xs text-cui-mute mt-0.5 truncate">
              {{ roleLabel(acc.role) }} · {{ accountSub(acc) }}
            </div>
          </div>
          <span
            v-if="acc.managed"
            class="text-[10px] leading-4 font-medium bg-cui-panel text-cui-body px-2 py-0.5 rounded-md tracking-wide"
          >
            MANAGED
          </span>
          <span
            v-else-if="acc.kyc.status === 'verified'"
            class="text-[10px] leading-4 font-medium bg-cui-ok/10 text-cui-ok px-2 py-0.5 rounded-md tracking-wide"
          >
            VERIFIED
          </span>
          <IconCheck
            v-if="acc.id === auth.activeAccountId"
            :size="16"
            class="text-cui-accent flex-shrink-0"
          />
        </button>
      </li>
      <li v-for="role in linkable" :key="role">
        <button
          type="button"
          class="w-full flex items-center gap-3 px-4 py-3 rounded-card border border-dashed border-cui-line text-left hover:bg-cui-panel transition-colors"
          @click="goLink(role)"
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
            <div class="text-sm font-bold text-cui-ink">Add a {{ roleLabel(role) }} account</div>
            <div class="text-xs text-cui-mute mt-0.5">{{ roleSub(role) }}</div>
          </div>
          <IconChevronRight :size="14" class="text-cui-mute" />
        </button>
      </li>
    </ul>
  </AppBottomSheet>
</template>
