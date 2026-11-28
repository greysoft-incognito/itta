<script setup lang="ts">
// "Connect a shop" bottom sheet (FRONTEND_TODO F.1). A client links a partner
// shop to their Itta measurements by creating a one-time code here and
// pasting it into the shop. Two steps in one sheet:
//
//   1. Setup: which profile the shop follows, and what it may read (sizes,
//      and optionally the exact measurements).
//   2. Code: the code, large and monospaced, with Copy, Share and a live
//      countdown to its 15-minute expiry.
//
// The code is returned once by the server and lives only in this component's
// memory: it is never stored, logged or sent to analytics. Closing the sheet
// throws it away; the client makes a new one.
//
// There is no push or poll for "linked" in v1, so "Done" just closes the
// sheet and tells the parent to refresh its access list.
import { computed, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import AppBottomSheet from '@/components/ui/AppBottomSheet.vue';
import AppToggle from '@/components/ui/AppToggle.vue';
import { RequestException } from '@/Exceptions/RequestException';
import {
  measurementsApi,
  type MeasurementLinkCode,
  type PartnerScope,
} from '@/services/api/measurements';
import { useMeasurementsStore } from '@/stores/measurements';
import { useAuthStore } from '@/stores/auth';
import { useUiStore } from '@/stores/ui';
import { useNow } from '@/composables/useNow';
import { copyToClipboard } from '@/utils/clipboard';
import { demoLinkCode, isDemoEmail } from '@/utils/demo-account';
import { userErrorMessage } from '@/utils/user-error';

interface Props {
  modelValue: boolean;
  /** Open with this profile pinned (from a profile's own page). */
  profileId?: string | null;
}
const props = withDefaults(defineProps<Props>(), { profileId: null });
const emit = defineEmits<{
  'update:modelValue': [open: boolean];
  /** The sheet closed after a code was created: refresh the access list. */
  done: [];
}>();

const router = useRouter();
const store = useMeasurementsStore();
const auth = useAuthStore();
const ui = useUiStore();
const now = useNow();

const isDemo = computed(() => isDemoEmail(auth.authUser?.email));

// '' = "always use my default profile" (no measurementId is sent).
const pinnedId = ref('');
const shareSizes = ref(true);
const shareExact = ref(false);
const creating = ref(false);
const error = ref('');
/** The server said there is no measurement profile to share. */
const needsProfile = ref(false);
const linkCode = ref<MeasurementLinkCode | null>(null);

// Reset to the defaults every time the sheet opens; drop the code when it
// closes so it cannot be read back later.
watch(
  () => props.modelValue,
  (open) => {
    if (open) {
      pinnedId.value = props.profileId ?? '';
      shareSizes.value = true;
      shareExact.value = false;
      error.value = '';
      needsProfile.value = false;
      linkCode.value = null;
      void store.load();
    } else {
      linkCode.value = null;
    }
  },
);

const scopes = computed<PartnerScope[]>(() => [
  ...(shareSizes.value ? (['sizes'] as const) : []),
  ...(shareExact.value ? (['measurements'] as const) : []),
]);
const hasProfiles = computed(() => store.profiles.length > 0);
const canCreate = computed(() => scopes.value.length > 0 && hasProfiles.value && !creating.value);

async function createCode() {
  if (!canCreate.value) return;
  creating.value = true;
  error.value = '';
  needsProfile.value = false;
  try {
    linkCode.value = isDemo.value
      ? demoLinkCode(scopes.value)
      : await measurementsApi.createLinkCode({
          scopes: scopes.value,
          ...(pinnedId.value ? { measurementId: pinnedId.value } : {}),
        });
  } catch (err) {
    const status = err instanceof RequestException ? err.statusCode : 0;
    if (status === 429) {
      error.value = 'Too many codes, try again in a minute.';
    } else if (status === 404) {
      // The pinned profile was deleted elsewhere: reload and ask again.
      pinnedId.value = '';
      await store.load(true).catch(() => undefined);
      error.value = 'That profile no longer exists. Pick a profile and try again.';
    } else if (status === 422) {
      error.value = err instanceof Error && err.message ? err.message : 'Check your choices.';
      needsProfile.value = !store.profiles.length || /profile/i.test(error.value);
    } else {
      error.value = userErrorMessage(err, 'Could not create a code. Try again.');
    }
  } finally {
    creating.value = false;
  }
}

// ── Code step ──
const msLeft = computed(() =>
  linkCode.value ? new Date(linkCode.value.expiresAt).getTime() - now.value : 0,
);
const expired = computed(() => !!linkCode.value && msLeft.value <= 0);
const countdown = computed(() => {
  const total = Math.max(0, Math.floor(msLeft.value / 1000));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
});
const canShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

async function copyCode() {
  if (!linkCode.value) return;
  const ok = await copyToClipboard(linkCode.value.code);
  ui.toast(
    ok ? 'Code copied' : "Couldn't copy. Long-press the code to copy it.",
    ok ? 'success' : 'info',
  );
}

async function shareCode() {
  if (!linkCode.value) return;
  try {
    await navigator.share({ text: linkCode.value.code });
  } catch {
    /* the user closed the share sheet: nothing to do */
  }
}

function newCode() {
  linkCode.value = null;
  error.value = '';
}

function close() {
  const created = !!linkCode.value;
  emit('update:modelValue', false);
  if (created) emit('done');
}

function onSheetToggle(open: boolean) {
  if (!open) close();
}

function goCreateProfile() {
  emit('update:modelValue', false);
  void router.push('/client/profile/measurements');
}
</script>

<template>
  <AppBottomSheet
    :model-value="modelValue"
    :title="linkCode ? 'Your shop code' : 'Connect a shop'"
    :sub="
      linkCode
        ? 'Paste it into the shop to link your sizes'
        : 'Shop anywhere that works with Itta, sized for you'
    "
    @update:model-value="onSheetToggle"
  >
    <!-- ═══ Step 2: the code ═══ -->
    <div v-if="linkCode" class="pb-1">
      <div
        :class="[
          'rounded-card px-4 py-5 text-center transition-colors',
          expired ? 'bg-cui-panel' : 'bg-cui-accent/10',
        ]"
      >
        <div
          :class="[
            'font-mono text-[26px] font-bold tracking-[0.08em] select-all break-all',
            expired ? 'text-cui-mute line-through' : 'text-cui-ink',
          ]"
          data-testid="link-code"
        >
          {{ linkCode.code }}
        </div>
        <div v-if="expired" class="text-sm font-semibold text-cui-err mt-2">This code expired</div>
        <div v-else class="text-xs text-cui-body mt-2" role="timer">
          Expires in <span class="font-bold tabular-nums text-cui-ink">{{ countdown }}</span>
        </div>
      </div>

      <template v-if="!expired">
        <div class="flex gap-2 mt-3">
          <button
            type="button"
            class="flex-1 py-2.5 rounded-btn bg-cui-accent text-white text-sm font-bold hover:bg-cui-accent-deep transition-colors"
            @click="copyCode"
          >
            Copy
          </button>
          <button
            v-if="canShare"
            type="button"
            class="flex-1 py-2.5 rounded-btn border border-cui-line text-cui-ink text-sm font-bold hover:bg-cui-panel transition-colors"
            @click="shareCode"
          >
            Share
          </button>
        </div>
        <p class="text-xs text-cui-mute leading-relaxed mt-3">
          Paste this code in the shop's profile or size settings. It works once.
        </p>
        <ul class="text-xs text-cui-body leading-relaxed mt-2 grid gap-1">
          <li v-if="linkCode.scopes.includes('sizes')">· The shop will see your sizes.</li>
          <li v-if="linkCode.scopes.includes('measurements')">
            · The shop will see your exact measurements.
          </li>
        </ul>
      </template>

      <button
        v-if="expired"
        type="button"
        class="w-full mt-3 py-2.5 rounded-btn bg-cui-accent text-white text-sm font-bold hover:bg-cui-accent-deep transition-colors"
        @click="newCode"
      >
        Get a new code
      </button>
      <button
        type="button"
        class="w-full mt-2 py-2.5 rounded-btn text-sm font-bold text-cui-body hover:bg-cui-panel transition-colors"
        @click="close"
      >
        Done
      </button>
    </div>

    <!-- ═══ Step 1: setup ═══ -->
    <div v-else class="pb-1">
      <!-- No profile yet: nothing to share. -->
      <div v-if="!store.loading && !hasProfiles" class="text-center py-4">
        <p class="text-sm text-cui-body leading-relaxed">
          You need a measurement profile before you can connect a shop.
        </p>
        <button
          type="button"
          class="mt-3 text-sm font-bold text-cui-accent py-2"
          @click="goCreateProfile"
        >
          Create a profile →
        </button>
      </div>

      <template v-else>
        <!-- Profile -->
        <div class="text-xs font-medium text-cui-body mb-1.5">Profile</div>
        <div class="grid gap-2" role="radiogroup" aria-label="Profile to share">
          <button
            type="button"
            role="radio"
            :aria-checked="pinnedId === ''"
            :class="[
              'w-full text-left border-[1.5px] rounded-card px-3.5 py-3 flex items-center gap-3 transition-colors',
              pinnedId === '' ? 'border-cui-accent bg-cui-accent/5' : 'border-cui-line',
            ]"
            @click="pinnedId = ''"
          >
            <span class="flex-1 min-w-0">
              <span class="block text-sm font-bold text-cui-ink">
                Always use my default profile
              </span>
              <span class="block text-xs text-cui-mute mt-0.5">
                The shop follows whichever profile is your default.
              </span>
            </span>
            <span
              :class="[
                'w-5 h-5 rounded-full border-2 shrink-0',
                pinnedId === '' ? 'border-cui-accent bg-cui-accent' : 'border-cui-line',
              ]"
            />
          </button>
          <template v-if="store.profiles.length > 1 || profileId">
            <button
              v-for="p in store.profiles"
              :key="p.id"
              type="button"
              role="radio"
              :aria-checked="pinnedId === p.id"
              :class="[
                'w-full text-left border-[1.5px] rounded-card px-3.5 py-3 flex items-center gap-3 transition-colors',
                pinnedId === p.id ? 'border-cui-accent bg-cui-accent/5' : 'border-cui-line',
              ]"
              @click="pinnedId = p.id"
            >
              <span class="flex-1 min-w-0">
                <span class="block text-sm font-bold text-cui-ink truncate">
                  Only “{{ p.label }}”
                </span>
                <span class="block text-xs text-cui-mute mt-0.5">
                  {{ p.isDefault ? 'Your default today. ' : '' }}Stays on this profile even if your
                  default changes.
                </span>
              </span>
              <span
                :class="[
                  'w-5 h-5 rounded-full border-2 shrink-0',
                  pinnedId === p.id ? 'border-cui-accent bg-cui-accent' : 'border-cui-line',
                ]"
              />
            </button>
          </template>
        </div>

        <!-- What to share -->
        <div class="text-xs font-medium text-cui-body mt-4 mb-1.5">What to share</div>
        <div class="border border-cui-line rounded-card divide-y divide-cui-line">
          <div class="flex items-center gap-3 px-3.5 py-3">
            <div class="flex-1 min-w-0">
              <div class="text-sm font-bold text-cui-ink">My sizes</div>
              <div class="text-xs text-cui-mute mt-0.5 leading-snug">
                Shops see your size, like M or EU 38, never your measurements.
              </div>
            </div>
            <AppToggle v-model="shareSizes" aria-label="Share my sizes" />
          </div>
          <div class="flex items-center gap-3 px-3.5 py-3">
            <div class="flex-1 min-w-0">
              <div class="text-sm font-bold text-cui-ink">My exact measurements</div>
              <div class="text-xs text-cui-mute mt-0.5 leading-snug">
                For made-to-measure shops. They'll see every number you've saved.
              </div>
            </div>
            <AppToggle v-model="shareExact" aria-label="Share my exact measurements" />
          </div>
        </div>
        <p
          v-if="shareExact"
          class="mt-2 px-3 py-2 rounded-btn bg-cui-warn/10 text-xs text-cui-ink leading-snug"
        >
          The shop you paste this code into will be able to read every measurement in this profile
          until you disconnect it.
        </p>

        <p v-if="error" class="mt-3 text-sm font-semibold text-cui-err leading-snug" role="alert">
          {{ error }}
          <button
            v-if="needsProfile"
            type="button"
            class="block mt-1 text-cui-accent font-bold"
            @click="goCreateProfile"
          >
            Create a profile →
          </button>
        </p>

        <button
          type="button"
          class="w-full mt-4 py-3 rounded-btn bg-cui-accent text-white text-sm font-bold hover:bg-cui-accent-deep transition-colors disabled:opacity-50 disabled:pointer-events-none"
          :disabled="!canCreate"
          @click="createCode"
        >
          {{ creating ? 'Creating…' : 'Create code' }}
        </button>
        <p v-if="!scopes.length" class="text-xs text-cui-mute text-center mt-2">
          Choose at least one thing to share.
        </p>
      </template>
    </div>
  </AppBottomSheet>
</template>
