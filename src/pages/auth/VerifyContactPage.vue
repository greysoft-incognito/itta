<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useRequest } from '@/services/alova';
import AppButton from '@/components/ui/AppButton.vue';
import AppInput from '@/components/ui/AppInput.vue';
import FormError from '@/components/ui/FormError.vue';
import AuthShell from '@/components/auth/AuthShell.vue';
import { authApi, type VerifyChannel } from '@/services/api/auth';
import { currentSession } from '@/services/session';
import { useAuthStore } from '@/stores/auth';
import { useUiStore } from '@/stores/ui';
import { toastUserError } from '@/utils/user-error';

const route = useRoute();
const router = useRouter();
const auth = useAuthStore();
const ui = useUiStore();

const isPhone = computed(() => route.params.channel === 'phone');
const channel = computed<VerifyChannel>(() => (isPhone.value ? 'sms' : 'email'));
const target = computed(() =>
  isPhone.value ? (auth.authUser?.phone ?? '') : (auth.authUser?.email ?? ''),
);
const verified = computed(() =>
  Boolean(isPhone.value ? auth.authUser?.phoneVerifiedAt : auth.authUser?.emailVerifiedAt),
);
const nextPath = computed(() =>
  typeof route.query.next === 'string' && route.query.next.startsWith('/')
    ? route.query.next
    : auth.dashboardPath(),
);

const code = ref('');
const sentOnce = ref(route.query.sent === '1');

const { send: doSend, loading: sending } = useRequest(
  (via: VerifyChannel) => authApi.sendVerification(via),
  { immediate: false },
);
const {
  send: doConfirm,
  loading: confirming,
  error,
} = useRequest((via: VerifyChannel, value: string) => authApi.confirmVerification(via, value), {
  immediate: false,
});

async function sendCode() {
  if (sending.value) return;
  try {
    await doSend(channel.value);
    sentOnce.value = true;
    ui.toast(isPhone.value ? 'Code sent by SMS' : 'Code sent to your email', 'success');
  } catch (err) {
    toastUserError(ui, err, 'Could not send a code');
  }
}

async function confirm() {
  if (confirming.value) return;
  if (!/^\d{6}$/.test(code.value.trim())) {
    ui.toast('Enter the 6-digit code', 'error');
    return;
  }
  try {
    await doConfirm(channel.value, code.value.trim());
    auth.setSession(await currentSession());
    ui.toast(isPhone.value ? 'Phone number verified' : 'Email verified', 'success');
    await router.replace(nextPath.value);
  } catch {
    // Shown by FormError below.
  }
}

function skip() {
  void router.replace(nextPath.value);
}

onMounted(() => {
  if (verified.value) return;
  // Without a phone number there's nothing to verify yet.
  if (isPhone.value && !target.value) return;
  if (!sentOnce.value) void sendCode();
});
</script>

<template>
  <AuthShell
    :eyebrow="isPhone ? 'VERIFY YOUR PHONE' : 'VERIFY YOUR EMAIL'"
    :title="verified ? 'You’re verified.' : 'Enter your code.'"
    :lead="
      verified
        ? `${target} is already verified.`
        : target
          ? `We ${isPhone ? 'texted' : 'emailed'} a 6-digit code to ${target}. It expires in 5 minutes.`
          : 'Add a phone number in Account & security first.'
    "
  >
    <div v-if="verified" class="px-5 py-6">
      <AppButton variant="primary" @click="skip">Continue</AppButton>
    </div>

    <form v-else-if="target" class="grid gap-4 px-5 py-6" @submit.prevent="confirm">
      <div>
        <AppInput
          v-model="code"
          type="text"
          inputmode="numeric"
          label="Verification code"
          placeholder="123456"
          autocomplete="one-time-code"
          required
        />
        <FormError field="code" :error="error" />
      </div>
      <FormError :error="error" :except="['code']" />
      <AppButton type="submit" variant="primary" :loading="confirming">Verify</AppButton>

      <!-- Codes don't always arrive, so the way out is a real button with
           the reassurance next to it, not a faint footer link. -->
      <div class="grid gap-3 mt-2 pt-5 border-t border-cui-line">
        <p class="text-sm text-cui-body text-center">
          Didn't get the code?
          <button
            type="button"
            class="font-bold text-cui-accent disabled:opacity-50"
            :disabled="sending"
            @click="sendCode"
          >
            {{ sending ? 'Sending…' : sentOnce ? 'Send a new code' : 'Send code' }}
          </button>
        </p>
        <AppButton variant="ghost" @click="skip">
          Verify {{ isPhone ? 'phone' : 'email' }} later
        </AppButton>
        <p class="text-xs text-cui-mute text-center">
          You can keep using Itta and verify anytime in Settings, under Account &amp; security.
        </p>
      </div>
    </form>

    <div v-else class="px-5 py-6">
      <AppButton variant="primary" @click="router.replace('/settings/account')">
        Go to Account & security
      </AppButton>
    </div>

    <!-- Only the no-phone-number state still needs a footer exit; the
         code form carries its own "verify later" button. -->
    <template v-if="!verified && !target" #footer>
      <button type="button" class="text-sm font-bold text-cui-accent" @click="skip">
        Do this later
      </button>
    </template>
  </AuthShell>
</template>
