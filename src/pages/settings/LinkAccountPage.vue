<script setup lang="ts">
// Mini onboarding for linking an additional account (the role the user
// doesn't already hold). Two fields for Client, three for Tailor (+
// specialisms), three for Seller (+ business categories).
import { computed, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import TopBar from '@/components/layout/TopBar.vue';
import BottomActionBar from '@/components/layout/BottomActionBar.vue';
import AppInput from '@/components/ui/AppInput.vue';
import { useAuthStore } from '@/stores/auth';
import { useUiStore } from '@/stores/ui';
import type { UserRole } from '@/types/domain';
import { toastUserError } from '@/utils/user-error';

const route = useRoute();
const router = useRouter();
const auth = useAuthStore();
const ui = useUiStore();

const role = computed<UserRole>(() => {
  const q = route.query.role;
  if (q === 'tailor') return 'tailor';
  if (q === 'seller') return 'seller';
  return 'client';
});
const otherRoleLabel = computed(() => {
  if (role.value === 'tailor') return 'Tailor';
  if (role.value === 'seller') return 'Seller';
  return 'Client';
});

const name = ref(auth.identity?.legalName ?? auth.user?.name ?? '');
const location = ref(
  auth.identity?.city ? `${auth.identity.city}, Nigeria` : (auth.user?.location ?? ''),
);
const specialismsRaw = ref(role.value === 'seller' ? 'Agbada, Kaftan, Fabrics' : 'Agbada, Kaftan');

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
      specialisms:
        role.value === 'tailor' || role.value === 'seller'
          ? specialismsRaw.value
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean)
          : undefined,
    });
    ui.toast(`${otherRoleLabel.value} account created`, 'success');
    void router.replace(auth.dashboardPath());
  } catch (err) {
    toastUserError(ui, err, 'Could not link account');
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <TopBar :title="`Become a ${otherRoleLabel}`" back-fallback="/settings/accounts" />

  <section class="px-5 pt-4 pb-2 bg-white">
    <h2 class="font-display text-xl text-cui-ink">Set up your {{ otherRoleLabel }} identity</h2>
    <p class="text-[12px] text-cui-body mt-1 leading-relaxed">
      <template v-if="role === 'tailor'">
        Your Tailor profile sits next to your other accounts. Clients see this name when they find
        your work, not the display name on your other accounts.
      </template>
      <template v-else-if="role === 'seller'">
        Your Seller profile is the storefront identity Clients see when they browse the marketplace.
        It can be a business name.
      </template>
      <template v-else>
        Your Client profile is what Tailors and Sellers see when you order. Change it any time.
      </template>
    </p>
  </section>

  <section class="px-5 py-4 grid gap-4 bg-white">
    <AppInput v-model="name" label="Display name" placeholder="e.g. Aisha Atelier" />
    <AppInput v-model="location" label="Location" placeholder="Lagos, Nigeria" />
    <AppInput
      v-if="role === 'tailor'"
      v-model="specialismsRaw"
      label="Specializations"
      hint="Comma-separated. e.g. Agbada, Aso-Oke, Kaftan"
      placeholder="Agbada, Aso-Oke"
    />
    <AppInput
      v-else-if="role === 'seller'"
      v-model="specialismsRaw"
      label="Categories you stock"
      hint="Comma-separated. e.g. Agbada, Fabrics, Caps"
      placeholder="Agbada, Fabrics"
    />
  </section>

  <section
    class="px-5 mt-2 py-3 bg-cui-panel border-y border-cui-line text-[11px] text-cui-body leading-relaxed"
  >
    Identity data (legal name, NIN, phone, KYC tier) is shared from your existing account. You'll be
    prompted to verify if a feature needs it.
  </section>

  <BottomActionBar
    :label="`Create ${otherRoleLabel} account`"
    variant="primary"
    :disabled="!canSave"
    :loading="saving"
    @click="save"
  />
</template>
