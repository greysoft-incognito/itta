<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import BackButton from '@/components/layout/BackButton.vue';
import AppInput from '@/components/ui/AppInput.vue';
import AppButton from '@/components/ui/AppButton.vue';
import AppToggle from '@/components/ui/AppToggle.vue';
import AppBottomSheet from '@/components/ui/AppBottomSheet.vue';
import { useAuthStore } from '@/stores/auth';
import { useUiStore } from '@/stores/ui';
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
const { send: sendDeletion } = useRequest((pwd: string) => accountApi.requestDeletion(pwd), {
  immediate: false,
});

function errorMessage(error: unknown): string {
  return (error as { message?: string })?.message ?? 'Something went wrong';
}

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
      ui.toast('Email updated — check your inbox to verify it', 'success');
    }
    if (wantsPassword && !emailChanged) {
      ui.toast('Password updated', 'success');
    }
    currentPassword.value = '';
    newPassword.value = '';
  } catch (error) {
    ui.toast(errorMessage(error), 'error');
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
  if (next) {
    twofaBusy.value = true;
    try {
      setup.value = await send2faSetup();
      twofaCode.value = '';
      show2faSetup.value = true;
    } catch (error) {
      ui.toast(errorMessage(error), 'error');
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
    ui.toast(errorMessage(error), 'error');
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
    ui.toast(errorMessage(error), 'error');
  } finally {
    twofaBusy.value = false;
  }
}

// ── Delete account (scheduled, 30-day grace) ──
async function confirmDelete() {
  if (!deletePassword.value) {
    ui.toast('Enter your password to confirm', 'error');
    return;
  }
  try {
    await sendDeletion(deletePassword.value);
    showDelete.value = false;
    deletePassword.value = '';
    ui.toast('Account deletion scheduled — you have 30 days to cancel', 'info');
    await router.replace('/auth/logout');
  } catch (error) {
    ui.toast(errorMessage(error), 'error');
  }
}
</script>

<template>
  <section
    class="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-line px-5 pt-3.5 pb-3 flex items-center justify-between"
  >
    <BackButton fallback="/settings" />
    <h1 class="text-base font-bold text-ink-1">Account &amp; security</h1>
    <span class="w-9 h-9" />
  </section>

  <section class="px-5 py-5 bg-white">
    <AppInput v-model="email" type="email" label="Email" autocomplete="email" />
  </section>

  <section class="px-5 py-4 border-y border-line/50 bg-white">
    <div class="text-xs font-bold text-ink-2 mb-3">Change password</div>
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

  <section class="px-5 py-4 border-b border-line/50 flex items-center justify-between bg-white">
    <div class="pr-4">
      <div class="text-sm font-bold text-ink-1">Two-factor authentication</div>
      <div class="text-[12px] text-ink-3 mt-0.5 leading-relaxed">
        Require a code from your phone when signing in on a new device.
      </div>
    </div>
    <AppToggle :model-value="twoFactor" :disabled="twofaBusy" @update:model-value="onToggle2fa" />
  </section>

  <section class="px-5 py-5 grid gap-4 bg-white">
    <AppButton variant="primary" :loading="saving" @click="save">Save changes</AppButton>

    <button
      type="button"
      class="w-full text-center text-sm font-bold text-coral py-3"
      @click="showDelete = true"
    >
      Delete account
    </button>
  </section>

  <AppBottomSheet v-model="showDelete" title="Delete your account?" sub="This can't be undone">
    <p class="text-sm text-ink-2 leading-relaxed mb-4">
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
      <button type="button" class="itta-btn bg-coral text-white" @click="confirmDelete">
        Yes, delete my account
      </button>
      <button type="button" class="itta-btn itta-btn-ghost" @click="showDelete = false">
        Keep my account
      </button>
    </div>
  </AppBottomSheet>

  <!-- Two-factor enrollment: scan/enter the key, then confirm with a code. -->
  <AppBottomSheet v-model="show2faSetup" title="Set up two-factor" sub="Use an authenticator app">
    <p class="text-sm text-ink-2 leading-relaxed mb-3">
      Add this key to your authenticator app (Google Authenticator, Authy, 1Password), then enter
      the 6-digit code it shows.
    </p>
    <div
      v-if="setup"
      class="bg-warm border border-line rounded-lg px-3 py-2.5 mb-4 break-all font-mono text-[13px] text-ink-1"
    >
      {{ setup.secret }}
    </div>
    <div class="grid gap-3">
      <AppInput v-model="twofaCode" label="6-digit code" inputmode="numeric" placeholder="123456" />
      <button
        type="button"
        class="itta-btn bg-navy-1 text-white"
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
        class="itta-btn bg-coral text-white"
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
