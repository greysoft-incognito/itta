<script setup lang="ts">
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import BackButton from '@/components/layout/BackButton.vue';
import AppInput from '@/components/ui/AppInput.vue';
import AppButton from '@/components/ui/AppButton.vue';
import AppToggle from '@/components/ui/AppToggle.vue';
import AppBottomSheet from '@/components/ui/AppBottomSheet.vue';
import { useAuthStore } from '@/stores/auth';
import { useUiStore } from '@/stores/ui';

const router = useRouter();
const auth = useAuthStore();
const ui = useUiStore();

const email = ref(auth.user?.email ?? '');
const currentPassword = ref('');
const newPassword = ref('');
const twoFactor = ref(false);
const showDelete = ref(false);
const saving = ref(false);

async function save() {
  saving.value = true;
  await new Promise((r) => setTimeout(r, 300));
  saving.value = false;
  ui.toast('Account updated', 'success');
}

async function confirmDelete() {
  showDelete.value = false;
  await auth.logout();
  ui.toast('Account deleted', 'info');
  await router.replace('/auth/login');
}
</script>

<template>
  <section class="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-line px-5 pt-3.5 pb-3 flex items-center justify-between">
    <BackButton fallback="/settings" />
    <h1 class="text-base font-bold text-ink-1">Account &amp; security</h1>
    <span class="w-9 h-9" />
  </section>

  <section class="px-5 py-5">
    <AppInput v-model="email" type="email" label="Email" autocomplete="email" />
  </section>

  <section class="px-5 py-4 border-y border-line/50">
    <div class="text-xs font-bold text-ink-2 mb-3">Change password</div>
    <div class="grid gap-3">
      <AppInput v-model="currentPassword" type="password" label="Current password" placeholder="••••••••" />
      <AppInput v-model="newPassword" type="password" label="New password" placeholder="At least 8 characters" />
    </div>
  </section>

  <section class="px-5 py-4 border-b border-line/50 flex items-center justify-between">
    <div class="pr-4">
      <div class="text-sm font-bold text-ink-1">Two-factor authentication</div>
      <div class="text-[12px] text-ink-3 mt-0.5 leading-relaxed">
        Require a code from your phone when signing in on a new device.
      </div>
    </div>
    <AppToggle v-model="twoFactor" />
  </section>

  <section class="px-5 py-5 grid gap-4">
    <AppButton variant="primary" :loading="saving" @click="save">Save changes</AppButton>

    <button
      type="button"
      class="w-full text-center text-sm font-bold text-coral py-3"
      @click="showDelete = true"
    >
      Delete account
    </button>
  </section>

  <AppBottomSheet
    v-model="showDelete"
    title="Delete your account?"
    sub="This can't be undone"
  >
    <p class="text-sm text-ink-2 leading-relaxed mb-4">
      Your profile, measurements, orders and saved items will be permanently removed.
    </p>
    <div class="grid gap-2.5">
      <button
        type="button"
        class="itta-btn bg-coral text-white"
        @click="confirmDelete"
      >
        Yes, delete my account
      </button>
      <button type="button" class="itta-btn itta-btn-ghost" @click="showDelete = false">
        Keep my account
      </button>
    </div>
  </AppBottomSheet>
</template>
