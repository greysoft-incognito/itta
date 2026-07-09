<script setup lang="ts">
// Admin-side user provisioning. Used to create internal roles (curator) +
// occasionally to onboard external users out-of-band (e.g. a Tailor we
// pre-seeded for a launch partner). Public signup never reaches this — it
// flows through /auth/register and is capped at the consumer roles.
import { computed, ref } from 'vue';
import { useRouter, RouterLink } from 'vue-router';
import { adminApi } from '@/services/api/admin';
import { useUiStore } from '@/stores/ui';
import type { UserRole } from '@/types/domain';
import { toastUserError } from '@/utils/user-error';

const router = useRouter();
const ui = useUiStore();

interface RoleOption {
  value: UserRole;
  label: string;
  hint: string;
}

const ROLE_OPTIONS: RoleOption[] = [
  { value: 'client', label: 'Client', hint: 'Buyer. Places sew requests + marketplace orders.' },
  {
    value: 'tailor',
    label: 'Tailor',
    hint: 'Tailor / designer. Takes commissions, runs a portfolio.',
  },
  {
    value: 'seller',
    label: 'Seller',
    hint: 'Storefront vendor for fabric, ready-mades, accessories.',
  },
  {
    value: 'curator',
    label: 'Curator',
    hint: 'Internal team. Ingests designs into the public library.',
  },
];

const name = ref('');
const email = ref('');
const role = ref<UserRole>('curator');
const location = ref('');
const notes = ref('');
const submitting = ref(false);

const canSubmit = computed(
  () => name.value.trim().length > 1 && /.+@.+\..+/.test(email.value.trim()) && !submitting.value,
);

async function submit() {
  if (!canSubmit.value) return;
  submitting.value = true;
  try {
    await adminApi.createUser({
      name: name.value.trim(),
      email: email.value.trim(),
      role: role.value,
      location: location.value.trim() || undefined,
      notes: notes.value.trim() || undefined,
    });
    ui.toast(`${role.value} account created — temporary password sent`, 'success');
    void router.replace('/admin/users');
  } catch (err) {
    toastUserError(ui, err, 'Could not create user');
  } finally {
    submitting.value = false;
  }
}
</script>

<template>
  <section class="px-8 py-6 max-w-3xl">
    <div class="flex items-center gap-2 text-[12px] text-ink-3 mb-1">
      <RouterLink to="/admin/users" class="hover:text-navy-1">Users</RouterLink>
      <span>›</span>
      <span class="text-ink-2">Create</span>
    </div>
    <h1 class="font-display text-2xl font-bold text-navy-1 mb-1">Create user</h1>
    <p class="text-sm text-ink-3 mb-6">
      Provision an account directly. Use this for internal roles (curator) and out-of-band
      onboarding. The system emails a temporary password to the supplied address.
    </p>

    <form class="bg-white border border-line rounded-card p-6 grid gap-5" @submit.prevent="submit">
      <!-- Role picker -->
      <div>
        <label class="block text-[11px] font-bold text-ink-3 tracking-wider uppercase mb-2"
          >Role</label
        >
        <div class="grid grid-cols-2 gap-2">
          <button
            v-for="opt in ROLE_OPTIONS"
            :key="opt.value"
            type="button"
            :class="[
              'text-left border rounded-card px-3 py-2.5 transition-colors',
              role === opt.value
                ? 'border-navy-1 bg-navy-1/5 ring-2 ring-navy-1/15'
                : 'border-line hover:border-gold',
            ]"
            @click="role = opt.value"
          >
            <div class="text-sm font-bold text-ink-1">{{ opt.label }}</div>
            <div class="text-[11px] text-ink-3 mt-0.5 leading-snug">{{ opt.hint }}</div>
          </button>
        </div>
      </div>

      <!-- Identity -->
      <div class="grid grid-cols-2 gap-4">
        <div>
          <label class="block text-[11px] font-bold text-ink-3 tracking-wider uppercase mb-1.5"
            >Full name</label
          >
          <input
            v-model="name"
            type="text"
            placeholder="Aisha Adekunle"
            class="w-full bg-white border border-line rounded-btn px-3 py-2 text-sm focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/20"
          />
        </div>
        <div>
          <label class="block text-[11px] font-bold text-ink-3 tracking-wider uppercase mb-1.5"
            >Email</label
          >
          <input
            v-model="email"
            type="email"
            placeholder="aisha@example.com"
            class="w-full bg-white border border-line rounded-btn px-3 py-2 text-sm focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/20"
          />
        </div>
      </div>

      <div>
        <label class="block text-[11px] font-bold text-ink-3 tracking-wider uppercase mb-1.5"
          >Location (optional)</label
        >
        <input
          v-model="location"
          type="text"
          placeholder="Lagos, Nigeria"
          class="w-full bg-white border border-line rounded-btn px-3 py-2 text-sm focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/20"
        />
      </div>

      <div>
        <label class="block text-[11px] font-bold text-ink-3 tracking-wider uppercase mb-1.5"
          >Notes (internal)</label
        >
        <textarea
          v-model="notes"
          rows="3"
          placeholder="Why this account is being created, partner ref, etc."
          class="w-full bg-white border border-line rounded-btn px-3 py-2 text-sm resize-none focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/20"
        />
      </div>

      <div class="flex items-center justify-end gap-2 pt-2 border-t border-line/60">
        <RouterLink
          to="/admin/users"
          class="text-sm font-bold text-ink-3 hover:text-navy-1 px-3 py-2"
        >
          Cancel
        </RouterLink>
        <button
          type="submit"
          :disabled="!canSubmit"
          class="bg-gold text-navy-1 font-bold text-sm px-5 py-2 rounded-btn hover:bg-gold/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {{
            submitting
              ? 'Creating…'
              : `Create ${ROLE_OPTIONS.find((r) => r.value === role)?.label.toLowerCase()}`
          }}
        </button>
      </div>
    </form>
  </section>
</template>
