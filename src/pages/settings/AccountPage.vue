<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { RouterLink } from 'vue-router';
import { useRouter } from 'vue-router';
import TopBar from '@/components/layout/TopBar.vue';
import AppInput from '@/components/ui/AppInput.vue';
import AppButton from '@/components/ui/AppButton.vue';
import AppToggle from '@/components/ui/AppToggle.vue';
import AppBottomSheet from '@/components/ui/AppBottomSheet.vue';
import { useAuthStore } from '@/stores/auth';
import { useUiStore } from '@/stores/ui';
import { toastUserError } from '@/utils/user-error';
import { useRequest } from '@/services/alova';
import { accountApi, type TwoFactorSetup } from '@/services/api/account';

const router = useRouter();
const auth = useAuthStore();
const ui = useUiStore();

const email = ref(auth.user?.email ?? '');
const currentPassword = ref('');
const newPassword = ref('');
const twoFactor = ref(false);
const showDelete = ref(false);
const deletePassword = ref('');
const saving = ref(false);

const { send: sendChangePassword } = useRequest(
  (current: string, next: string) => accountApi.changePassword(current, next),
  { immediate: false },
);
const { send: sendChangeEmail } = useRequest(
  (next: string, current: string) => accountApi.changeEmail(next, current),
  { immediate: false },
);
const { send: sendDeletion, loading: deleting } = useRequest(
  (pwd: string) => accountApi.requestDeletion(pwd),
  {
    immediate: false,
  },
);

// ── Verification status ──
const emailVerified = computed(() => Boolean(auth.authUser?.emailVerifiedAt));
const phone = computed(() => auth.authUser?.phone ?? '');
const phoneVerified = computed(() => Boolean(auth.authUser?.phoneVerifiedAt));
const verifyLink = (channel: 'email' | 'phone') => ({
  path: `/verify/${channel}`,
  query: { next: '/settings/account' },
});

// ── Save email / password ──
async function save() {
  const emailChanged = email.value.trim() !== (auth.user?.email ?? '');
  const wantsPassword = newPassword.value.length > 0;

  if (!emailChanged && !wantsPassword) {
    ui.toast('Nothing to update', 'info');
    return;
  }
  if (!currentPassword.value) {
    ui.toast('Enter your current password to make changes', 'error');
    return;
  }

  saving.value = true;
  try {
    if (wantsPassword) {
      await sendChangePassword(currentPassword.value, newPassword.value);
    }
    if (emailChanged) {
      await sendChangeEmail(email.value.trim(), currentPassword.value);
      auth.updateEmail(email.value.trim());
      ui.toast('Email updated, enter the code we sent to verify it', 'success');
      // The API already sent a code to the new address.
      currentPassword.value = '';
      newPassword.value = '';
      await router.push({
        path: '/verify/email',
        query: { sent: '1', next: '/settings/account' },
      });
      return;
    }
    if (wantsPassword && !emailChanged) {
      ui.toast('Password updated', 'success');
    }
    currentPassword.value = '';
    newPassword.value = '';
  } catch (error) {
    toastUserError(ui, error, 'Could not save those changes.', 'account:save');
  } finally {
    saving.value = false;
  }
}

// ── Two-factor (TOTP) ──
const { send: fetch2faStatus } = useRequest(() => accountApi.twoFactorStatus(), {
  immediate: false,
});
const { send: send2faSetup } = useRequest(() => accountApi.twoFactorSetup(), { immediate: false });
const { send: send2faEnable } = useRequest((code: string) => accountApi.twoFactorEnable(code), {
  immediate: false,
});
const { send: send2faDisable } = useRequest((pwd: string) => accountApi.twoFactorDisable(pwd), {
  immediate: false,
});

const show2faSetup = ref(false);
const show2faDisable = ref(false);
const setup = ref<TwoFactorSetup | null>(null);
const twofaCode = ref('');
const disablePassword = ref('');
const twofaBusy = ref(false);

onMounted(async () => {
  try {
    const status = await fetch2faStatus();
    twoFactor.value = status.enabled;
  } catch {
    // Leave the toggle off if status can't be read.
  }
});

async function onToggle2fa(next: boolean) {
  // The log in screen has no step to enter a code yet, so an account with
  // two-factor on cannot sign in again. Turning it off stays possible.
  if (next) {
    ui.toast('Two-factor sign-in is not available yet', 'info');
    return;
  }
  if (next) {
    twofaBusy.value = true;
    try {
      setup.value = await send2faSetup();
      twofaCode.value = '';
      show2faSetup.value = true;
    } catch (error) {
      toastUserError(ui, error, 'Could not start two-factor setup.', 'account:2fa-setup');
    } finally {
      twofaBusy.value = false;
    }
  } else {
    disablePassword.value = '';
    show2faDisable.value = true;
  }
}

async function confirmEnable2fa() {
  twofaBusy.value = true;
  try {
    await send2faEnable(twofaCode.value.trim());
    twoFactor.value = true;
    show2faSetup.value = false;
    ui.toast('Two-factor enabled', 'success');
  } catch (error) {
    toastUserError(ui, error, 'Could not enable two-factor.', 'account:2fa-enable');
  } finally {
    twofaBusy.value = false;
  }
}

async function confirmDisable2fa() {
  twofaBusy.value = true;
  try {
    await send2faDisable(disablePassword.value);
    twoFactor.value = false;
    show2faDisable.value = false;
    ui.toast('Two-factor disabled', 'success');
  } catch (error) {
    toastUserError(ui, error, 'Could not disable two-factor.', 'account:2fa-disable');
  } finally {
    twofaBusy.value = false;
  }
}

// ── Delete account (scheduled, 30-day grace) ──
async function confirmDelete() {
  if (deleting.value) return;
  if (!deletePassword.value) {
    ui.toast('Enter your password to confirm', 'error');
    return;
  }
  try {
    await sendDeletion(deletePassword.value);
    showDelete.value = false;
    deletePassword.value = '';
    ui.toast('Account deletion scheduled, you have 30 days to cancel', 'info');
    await router.replace({ name: 'logout' });
  } catch (error) {
    toastUserError(ui, error, 'Could not schedule the deletion.', 'account:delete');
  }
}
</script>

<template>
  <TopBar title="Account & security" back-fallback="/settings" />

  <section class="px-5 py-5 bg-white">
    <AppInput v-model="email" type="email" label="Email" autocomplete="email" />
    <div class="mt-2 flex items-center gap-2 text-[12px]">
      <span v-if="emailVerified" class="font-bold text-cui-ok">✓ Verified</span>
      <template v-else>
        <span class="font-bold text-cui-warn">Not verified</span>
        <RouterLink :to="verifyLink('email')" class="font-bold text-cui-accent">
          Verify now →
        </RouterLink>
      </template>
    </div>

    <div v-if="phone" class="mt-4 flex items-center justify-between gap-3">
      <div class="min-w-0">
        <div class="text-xs font-medium text-cui-body">Phone</div>
        <div class="text-sm font-semibold text-cui-ink truncate">{{ phone }}</div>
      </div>
      <span v-if="phoneVerified" class="text-[12px] font-bold text-cui-ok shrink-0">
        ✓ Verified
      </span>
      <RouterLink
        v-else
        :to="verifyLink('phone')"
        class="text-[12px] font-bold text-cui-accent shrink-0"
      >
        Verify →
      </RouterLink>
    </div>
  </section>

  <section class="px-5 py-4 border-y border-cui-line bg-white">
    <div class="text-xs font-bold text-cui-body mb-3">Change password</div>
    <div class="grid gap-3">
      <AppInput
        v-model="currentPassword"
        type="password"
        label="Current password"
        placeholder="••••••••"
      />
      <AppInput
        v-model="newPassword"
        type="password"
        label="New password"
        placeholder="At least 8 characters"
      />
    </div>
  </section>

  <section class="px-5 py-4 border-b border-cui-line flex items-center justify-between bg-white">
    <div class="pr-4">
      <div class="text-sm font-bold text-cui-ink">Two-factor authentication</div>
      <div class="text-[12px] text-cui-mute mt-0.5 leading-relaxed">
        {{
          twoFactor
            ? 'On for this account. Turn it off here.'
            : 'Coming soon: a code from your phone when signing in on a new device.'
        }}
      </div>
    </div>
    <AppToggle :model-value="twoFactor" :disabled="twofaBusy" @update:model-value="onToggle2fa" />
  </section>

  <section class="px-5 py-5 grid gap-4 bg-white">
    <AppButton variant="primary" :loading="saving" @click="save">Save changes</AppButton>

    <button
      type="button"
      class="w-full text-center text-sm font-bold text-cui-err py-3"
      @click="showDelete = true"
    >
      Delete account
    </button>
  </section>

  <AppBottomSheet
    v-model="showDelete"
    title="Delete your account?"
    sub="You have 30 days to change your mind"
  >
    <p class="text-sm text-cui-body leading-relaxed mb-4">
      Your profile, measurements, orders and saved items will be permanently removed after a 30-day
      grace period. Sign back in within 30 days to cancel.
    </p>
    <div class="grid gap-3">
      <AppInput
        v-model="deletePassword"
        type="password"
        label="Confirm your password"
        placeholder="••••••••"
      />
      <button
        type="button"
        class="itta-btn bg-cui-err text-white disabled:opacity-60"
        :disabled="deleting"
        @click="confirmDelete"
      >
        {{ deleting ? 'Scheduling…' : 'Yes, delete my account' }}
      </button>
      <button type="button" class="itta-btn itta-btn-ghost" @click="showDelete = false">
        Keep my account
      </button>
    </div>
  </AppBottomSheet>

  <!-- Two-factor enrollment: scan/enter the key, then confirm with a code. -->
  <AppBottomSheet v-model="show2faSetup" title="Set up two-factor" sub="Use an authenticator app">
    <p class="text-sm text-cui-body leading-relaxed mb-3">
      Add this key to your authenticator app (Google Authenticator, Authy, 1Password), then enter
      the 6-digit code it shows.
    </p>
    <div
      v-if="setup"
      class="bg-cui-panel border border-cui-line rounded-lg px-3 py-2.5 mb-4 break-all font-mono text-[13px] text-cui-ink"
    >
      {{ setup.secret }}
    </div>
    <div class="grid gap-3">
      <AppInput v-model="twofaCode" label="6-digit code" inputmode="numeric" placeholder="123456" />
      <button
        type="button"
        class="itta-btn bg-cui-accent text-white"
        :disabled="twofaBusy"
        @click="confirmEnable2fa"
      >
        Enable two-factor
      </button>
      <button type="button" class="itta-btn itta-btn-ghost" @click="show2faSetup = false">
        Cancel
      </button>
    </div>
  </AppBottomSheet>

  <!-- Disable two-factor: confirm with the account password. -->
  <AppBottomSheet
    v-model="show2faDisable"
    title="Turn off two-factor?"
    sub="Confirm with your password"
  >
    <div class="grid gap-3">
      <AppInput v-model="disablePassword" type="password" label="Password" placeholder="••••••••" />
      <button
        type="button"
        class="itta-btn bg-cui-err text-white"
        :disabled="twofaBusy"
        @click="confirmDisable2fa"
      >
        Turn off two-factor
      </button>
      <button type="button" class="itta-btn itta-btn-ghost" @click="show2faDisable = false">
        Keep it on
      </button>
    </div>
  </AppBottomSheet>
</template>
