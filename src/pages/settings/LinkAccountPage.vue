<script setup lang="ts">
// Mini onboarding for linking the second account (other role).
// Two fields for Client (display name + location), three for Creator (+ specialisms).
import { computed, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import TopBar from '@/components/layout/TopBar.vue';
import BottomActionBar from '@/components/layout/BottomActionBar.vue';
import AppInput from '@/components/ui/AppInput.vue';
import { useAuthStore } from '@/stores/auth';
import { useUiStore } from '@/stores/ui';
import type { UserRole } from '@/types/domain';

const route = useRoute();
const router = useRouter();
const auth = useAuthStore();
const ui = useUiStore();

const role = computed<UserRole>(() => (route.query.role === 'creator' ? 'creator' : 'client'));
const otherRoleLabel = computed(() => (role.value === 'creator' ? 'Creator' : 'Client'));

const name = ref(auth.identity?.legalName ?? auth.user?.name ?? '');
const location = ref(auth.identity?.city ? `${auth.identity.city}, Nigeria` : auth.user?.location ?? '');
const specialismsRaw = ref('Agbada, Kaftan');

const saving = ref(false);

const canSave = computed(() => name.value.trim().length > 1 && location.value.trim().length > 1);

async function save() {
  if (!canSave.value || saving.value) return;
  if (!auth.linkableRoles.includes(role.value)) {
    ui.toast(`You already have a ${otherRoleLabel.value} account`, 'warning');
    void router.replace('/settings/accounts');
    return;
  }
  saving.value = true;
  try {
    await auth.linkAccount(role.value, {
      name: name.value.trim(),
      location: location.value.trim(),
      specialisms: role.value === 'creator'
        ? specialismsRaw.value.split(',').map((s) => s.trim()).filter(Boolean)
        : undefined,
    });
    ui.toast(`${otherRoleLabel.value} account created`, 'success');
    void router.replace(auth.dashboardPath());
  } catch (err) {
    ui.toast(err instanceof Error ? err.message : 'Could not link account', 'error');
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <TopBar :title="`Become a ${otherRoleLabel}`" back-fallback="/settings/accounts" />

  <section class="px-5 pt-4 pb-2">
    <h2 class="font-display text-xl text-ink-1">
      Set up your {{ otherRoleLabel }} identity
    </h2>
    <p class="text-[12px] text-ink-2 mt-1 leading-relaxed">
      <template v-if="role === 'creator'">
        Your Creator profile sits next to your Client account. Clients will see this name, not
        your Client display name.
      </template>
      <template v-else>
        Your Client profile is what Clients show when ordering. You can change it any time.
      </template>
    </p>
  </section>

  <section class="px-5 py-4 grid gap-4">
    <AppInput v-model="name" label="Display name" placeholder="e.g. Aisha Atelier" />
    <AppInput v-model="location" label="Location" placeholder="Lagos, Nigeria" />
    <AppInput
      v-if="role === 'creator'"
      v-model="specialismsRaw"
      label="Specialisms"
      hint="Comma-separated. e.g. Agbada, Aso-Oke, Kaftan"
      placeholder="Agbada, Aso-Oke"
    />
  </section>

  <section class="px-5 mt-2 py-3 bg-warm/40 border-y border-line/50 text-[11px] text-ink-2 leading-relaxed">
    Identity data (legal name, NIN, phone, KYC tier) is shared from your existing account.
    You'll be prompted to verify if a feature needs it.
  </section>

  <BottomActionBar
    :label="`Create ${otherRoleLabel} account`"
    variant="primary"
    :disabled="!canSave"
    :loading="saving"
    @click="save"
  />
</template>
