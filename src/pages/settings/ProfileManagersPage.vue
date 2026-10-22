<script setup lang="ts">
// Delegation management for the owner of a tailor profile: hand a curator
// management of this profile (by their curation code, with a scope) and revoke
// it. Also shows the signed-in curator their own code to share. Acts on the
// active tailor profile (X-Itta-Profile header), so it must be one you own.
import { computed, reactive } from 'vue';
import { invalidateCache } from 'alova';
import { useRequest } from '@/services/alova';
import TopBar from '@/components/layout/TopBar.vue';
import { managersApi } from '@/services/api/managers';
import { useAuthStore } from '@/stores/auth';
import { useUiStore } from '@/stores/ui';
import { toastUserError } from '@/utils/user-error';

const auth = useAuthStore();
const ui = useUiStore();

const isOwnedTailor = computed(() => auth.isTailor && !auth.currentAccount?.managed);

const MANAGER_SCOPES = ['catalog', 'orders', 'inbox', 'payouts'] as const;
const form = reactive({ curationCode: '', scope: ['catalog', 'orders', 'inbox'] as string[] });
function toggleScope(s: string): void {
  const i = form.scope.indexOf(s);
  if (i === -1) form.scope.push(s);
  else form.scope.splice(i, 1);
}

const {
  data: managers,
  send: reloadManagers,
  loading,
} = useRequest(() => managersApi.list(), {
  immediate: isOwnedTailor.value,
  initialData: [],
});

async function refresh(): Promise<void> {
  await invalidateCache(managersApi.list());
  await reloadManagers();
}

const { send: delegate, loading: delegating } = useRequest(
  () => managersApi.delegate({ curationCode: form.curationCode.trim(), scope: [...form.scope] }),
  { immediate: false },
)
  .onSuccess(async () => {
    ui.toast('Curator delegated', 'success');
    form.curationCode = '';
    form.scope = ['catalog', 'orders', 'inbox'];
    await refresh();
  })
  .onError((e) => toastUserError(ui, e.error, 'Could not delegate that profile.', 'manager:add'));

const { send: revoke } = useRequest((managerUserId: string) => managersApi.revoke(managerUserId), {
  immediate: false,
})
  .onSuccess(async () => {
    ui.toast('Delegation revoked', 'success');
    await refresh();
  })
  .onError((e) =>
    toastUserError(ui, e.error, 'Could not revoke that delegation.', 'manager:revoke'),
  );

async function copyCode(): Promise<void> {
  if (!auth.curationCode) return;
  try {
    await navigator.clipboard.writeText(auth.curationCode);
    ui.toast('Curation code copied', 'success');
  } catch {
    ui.toast('Copy failed', 'error');
  }
}
</script>

<template>
  <TopBar title="Managers" back-fallback="/settings/accounts" />

  <!-- A curator's own code to share with owners who want to delegate to them. -->
  <section v-if="auth.isCuratorUser && auth.curationCode" class="px-5 pt-4">
    <div class="bg-cui-accent/5 border border-cui-accent/20 rounded-card p-4">
      <div class="text-[10px] font-bold text-cui-mute tracking-wider mb-1">YOUR CURATION CODE</div>
      <div class="flex items-center gap-2">
        <span class="font-mono text-lg font-bold text-cui-ink">{{ auth.curationCode }}</span>
        <button
          type="button"
          class="ml-auto text-cui-mute hover:text-cui-ink"
          title="Copy"
          aria-label="Copy curation code"
          @click="copyCode"
        >
          <svg
            viewBox="0 0 24 24"
            class="w-[18px] h-[18px] stroke-current fill-none"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
            <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" />
          </svg>
        </button>
      </div>
      <p class="text-[11px] text-cui-mute mt-1">
        Share this with a tailor or seller so they can delegate their profile to you.
      </p>
    </div>
  </section>

  <template v-if="isOwnedTailor">
    <p class="px-5 pt-4 pb-2 text-[12px] text-cui-body leading-relaxed">
      Let a curator manage this tailor profile on your behalf. They act as your profile but can only
      do what you grant; payouts always settle to your account.
    </p>

    <!-- Current managers -->
    <section class="bg-white border-y border-cui-line">
      <div v-if="loading && !managers.length" class="px-5 py-4 text-sm text-cui-mute">Loading…</div>
      <div v-else-if="!managers.length" class="px-5 py-4 text-sm text-cui-mute">
        No curators manage this profile yet.
      </div>
      <div
        v-for="m in managers"
        :key="m.id"
        class="flex items-center gap-3 px-5 py-3.5 border-t border-cui-line first:border-t-0"
      >
        <div class="min-w-0 flex-1">
          <div class="text-sm font-bold text-cui-ink truncate">
            {{ m.manager?.name || 'Curator' }}
          </div>
          <div class="text-[11px] text-cui-mute mt-0.5">
            {{ m.grantedBy === 'admin' ? 'Assigned by admin' : 'Delegated by you' }} ·
            {{ m.scope.join(', ') || 'no scope' }}
          </div>
        </div>
        <button
          class="text-cui-err text-sm font-bold hover:text-cui-err/80 shrink-0"
          @click="revoke(m.managerUserId)"
        >
          Revoke
        </button>
      </div>
    </section>

    <!-- Delegate to a curator -->
    <section class="mt-6 px-5">
      <h2 class="text-[10px] font-bold text-cui-mute tracking-wider mb-2">DELEGATE TO A CURATOR</h2>
      <div class="bg-white border border-cui-line rounded-card p-4 grid gap-3">
        <input
          v-model="form.curationCode"
          type="text"
          placeholder="Curation code (e.g. CUR-AB12CD)"
          class="w-full border border-cui-line rounded-btn px-3 py-2.5 text-sm font-mono uppercase"
        />
        <div class="flex flex-wrap gap-3">
          <label
            v-for="s in MANAGER_SCOPES"
            :key="s"
            class="inline-flex items-center gap-1.5 text-[12px] text-cui-body capitalize cursor-pointer"
          >
            <input type="checkbox" :checked="form.scope.includes(s)" @change="toggleScope(s)" />
            {{ s }}
          </label>
        </div>
        <button
          class="bg-cui-accent text-white text-sm font-bold px-4 py-2.5 rounded-btn hover:bg-cui-accent-deep disabled:opacity-50"
          :disabled="!form.curationCode.trim() || delegating"
          @click="delegate(undefined)"
        >
          Delegate profile
        </button>
      </div>
    </section>
  </template>

  <p v-else class="px-5 pt-6 text-[12px] text-cui-mute leading-relaxed">
    Switch to a tailor profile you own to manage who can act on it.
  </p>
</template>
