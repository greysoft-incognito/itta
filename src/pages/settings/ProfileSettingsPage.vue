<script setup lang="ts">
// Role-aware editable profile fields. Lives under /settings/profile.
// Previously embedded inside the Creator Profile page; moved here as part of
// the Profile-as-dashboard refactor.
import { computed, onMounted, ref } from 'vue';
import TopBar from '@/components/layout/TopBar.vue';
import AppButton from '@/components/ui/AppButton.vue';
import AppInput from '@/components/ui/AppInput.vue';
import PhotoUploader from '@/components/ui/PhotoUploader.vue';
import { useRequest } from '@/services/alova';
import { useAuthStore } from '@/stores/auth';
import { useUiStore } from '@/stores/ui';
import { useGamificationTracker } from '@/composables/useGamificationTracker';
import { profilesApi, type UpdateProfilePayload } from '@/services/api/profiles';
import { avatarApi } from '@/services/api/avatar';
import { currentSession } from '@/services/session';
import { formatNaira } from '@/utils/format';
import type { Creator, Client } from '@/types/domain';

const auth = useAuthStore();
const ui = useUiStore();
const { track } = useGamificationTracker();

// Avatar files upload through the dedicated /me/avatar endpoint (axios/multipart);
// PhotoUploader calls this and stores the returned media — never a data URL.
function uploadAvatar(file: File): Promise<{ id: string; url: string }> {
  return Promise.resolve(avatarApi.upload(file));
}

const { send: saveProfile } = useRequest(
  (payload: UpdateProfilePayload) => profilesApi.update(payload),
  { immediate: false },
);

const isCreator = computed(() => auth.role === 'creator');
const dirty = ref(false);
const saving = ref(false);

// Both roles
const name = ref('');
const location = ref('');
const avatarImages = ref<string[]>([]); // single-image uploader

// Creator-only
const bio = ref('');
const startingPrice = ref('');
const specialismsInput = ref('');
const creatorType = ref<NonNullable<Creator['creatorType']> | ''>('');

const creatorTypes: { key: NonNullable<Creator['creatorType']>; label: string }[] = [
  { key: 'tailor', label: 'Tailor' },
  { key: 'designer', label: 'Designer' },
  { key: 'seller', label: 'Seller' },
  { key: 'stylist', label: 'Stylist' },
  { key: 'fabric-vendor', label: 'Fabric vendor' },
];

onMounted(() => {
  if (!auth.user) return;
  name.value = auth.user.name;
  location.value = auth.user.location ?? '';
  if (auth.user.avatarUrl) avatarImages.value = [auth.user.avatarUrl];
  if (isCreator.value) {
    const f = auth.user as Creator;
    bio.value = f.bio ?? '';
    startingPrice.value = String(f.startingPrice ?? '');
    specialismsInput.value = f.specialisms.join(', ');
    creatorType.value = f.creatorType ?? '';
  }
});

function markDirty() {
  dirty.value = true;
}

async function save() {
  if (!auth.user || saving.value) return;
  saving.value = true;
  try {
    // The avatar is already uploaded on selection (PhotoUploader → /me/avatar);
    // here we persist the text fields, then re-pull the session so everything
    // (name/location/bio/avatar) reflects the server.
    const payload: UpdateProfilePayload = {
      name: name.value.trim() || undefined,
      location: location.value.trim() || undefined,
    };
    if (isCreator.value) {
      payload.bio = bio.value;
      if (creatorType.value) payload.creatorType = creatorType.value;
      const n = Number(startingPrice.value);
      if (n > 0) payload.startingPrice = n;
      payload.specialisms = specialismsInput.value
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
    }

    await saveProfile(payload);
    auth.setSession(await currentSession());

    dirty.value = false;
    ui.toast('Profile updated', 'success');

    // Fire profile-completed once when name + location + avatar are all set.
    const u = auth.user;
    const complete =
      Boolean(u?.name?.trim()) && Boolean(u?.location?.trim()) && Boolean(u?.avatarUrl);
    if (complete && u) {
      track('profile-completed', { key: `profile-${u.id}` });
    }
  } catch (e) {
    ui.toast(e instanceof Error ? e.message : 'Could not update profile', 'error');
  } finally {
    saving.value = false;
  }
}

const startingPriceHint = computed(() => {
  const n = Number(startingPrice.value);
  if (!n || !isCreator.value) return '';
  const f = auth.user as Client | Creator;
  const creator = f as Creator;
  return `Clients see "${formatNaira(n || creator.startingPrice, { compact: true })}+" on your cards`;
});
</script>

<template>
  <TopBar title="Profile" back-fallback="/settings">
    <template #action>
      <button
        type="button"
        class="text-xs font-bold text-gold disabled:opacity-40 disabled:cursor-not-allowed"
        :disabled="!dirty || saving"
        @click="save"
      >
        Save
      </button>
    </template>
  </TopBar>

  <section v-if="auth.user" class="px-5 py-5 grid gap-4">
    <!-- Avatar -->
    <div>
      <span class="block text-xs font-bold text-ink-2 mb-1.5">Avatar</span>
      <PhotoUploader
        v-model="avatarImages"
        :max="1"
        :uploader="uploadAvatar"
        hint="One photo. JPG / PNG."
        @update:model-value="markDirty"
      />
    </div>

    <!-- Name -->
    <AppInput v-model="name" label="Display name" placeholder="Your name" @update:model-value="markDirty" />

    <!-- Location -->
    <AppInput
      v-model="location"
      label="Location"
      placeholder="e.g. Lekki, Lagos"
      @update:model-value="markDirty"
    />

    <!-- Creator-only fields -->
    <template v-if="isCreator">
      <div>
        <span class="block text-xs font-bold text-ink-2 mb-1.5">I am a…</span>
        <div class="flex flex-wrap gap-2">
          <button
            v-for="t in creatorTypes"
            :key="t.key"
            type="button"
            :class="[
              'px-3.5 py-2 rounded-full text-sm font-semibold border transition-colors',
              creatorType === t.key
                ? 'border-navy-1 bg-navy-1 text-white'
                : 'border-line/60 text-ink-2 hover:bg-warm/40',
            ]"
            @click="creatorType = t.key; markDirty()"
          >
            {{ t.label }}
          </button>
        </div>
      </div>

      <label class="block">
        <span class="block text-xs font-bold text-ink-2 mb-1.5">Bio</span>
        <textarea
          v-model="bio"
          rows="3"
          placeholder="Tell Clients what you do best"
          class="w-full bg-white border-[1.5px] border-line rounded-btn px-4 py-3 text-sm text-ink-1 placeholder:text-ink-3 focus:border-gold focus:outline-none focus:ring-[3px] focus:ring-gold/20"
          @input="markDirty"
        />
      </label>

      <AppInput
        v-model="specialismsInput"
        label="Specialisms (comma-separated)"
        placeholder="Agbada, Kaftan, Aso-Oke"
        @update:model-value="markDirty"
      />

      <AppInput
        v-model="startingPrice"
        type="text"
        inputmode="numeric"
        label="Starting price (NGN)"
        placeholder="10000"
        :hint="startingPriceHint"
        @update:model-value="markDirty"
      />
    </template>

    <AppButton variant="gold" :disabled="!dirty" :loading="saving" class="mt-2" @click="save">
      Save changes
    </AppButton>
  </section>

  <main v-else class="min-h-[60vh] grid place-items-center text-ink-3">Not signed in.</main>
</template>
