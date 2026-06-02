<script setup lang="ts">
// Role-aware editable profile fields. Lives under /settings/profile.
// Previously embedded inside the Fashioner Profile page; moved here as part of
// the Profile-as-dashboard refactor.
import { computed, onMounted, ref } from 'vue';
import TopBar from '@/components/layout/TopBar.vue';
import AppButton from '@/components/ui/AppButton.vue';
import AppInput from '@/components/ui/AppInput.vue';
import PhotoUploader from '@/components/ui/PhotoUploader.vue';
import { useAuthStore } from '@/stores/auth';
import { useUiStore } from '@/stores/ui';
import { useGamificationTracker } from '@/composables/useGamificationTracker';
import { formatNaira } from '@/utils/format';
import type { Fashioner, Sewee } from '@/types/domain';

const auth = useAuthStore();
const ui = useUiStore();
const { track } = useGamificationTracker();

const isFashioner = computed(() => auth.role === 'fashioner');
const dirty = ref(false);
const saving = ref(false);

// Both roles
const name = ref('');
const location = ref('');
const avatarImages = ref<string[]>([]); // single-image uploader

// Fashioner-only
const bio = ref('');
const startingPrice = ref('');
const specialismsInput = ref('');

onMounted(() => {
  if (!auth.user) return;
  name.value = auth.user.name;
  location.value = auth.user.location ?? '';
  if (auth.user.avatarUrl) avatarImages.value = [auth.user.avatarUrl];
  if (isFashioner.value) {
    const f = auth.user as Fashioner;
    bio.value = f.bio ?? '';
    startingPrice.value = String(f.startingPrice ?? '');
    specialismsInput.value = f.specialisms.join(', ');
  }
});

function markDirty() {
  dirty.value = true;
}

async function save() {
  if (!auth.user || saving.value) return;
  saving.value = true;
  try {
    // Mock save — mutate the auth user record in-place. Real backend swap point.
    auth.user.name = name.value.trim() || auth.user.name;
    auth.user.location = location.value.trim() || auth.user.location;
    auth.user.avatarUrl = avatarImages.value[0];

    if (isFashioner.value) {
      const f = auth.user as Fashioner;
      f.bio = bio.value;
      const n = Number(startingPrice.value);
      if (n > 0) f.startingPrice = n;
      f.specialisms = specialismsInput.value
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
    }

    dirty.value = false;
    ui.toast('Profile updated', 'success');

    // Fire profile-completed once when name + location + avatar are all set.
    const complete =
      Boolean(auth.user.name?.trim()) &&
      Boolean(auth.user.location?.trim()) &&
      Boolean(auth.user.avatarUrl);
    if (complete) {
      track('profile-completed', { key: `profile-${auth.user.id}` });
    }
  } finally {
    saving.value = false;
  }
}

const startingPriceHint = computed(() => {
  const n = Number(startingPrice.value);
  if (!n || !isFashioner.value) return '';
  const f = auth.user as Sewee | Fashioner;
  const fashioner = f as Fashioner;
  return `Sewees see "${formatNaira(n || fashioner.startingPrice, { compact: true })}+" on your cards`;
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

    <!-- Fashioner-only fields -->
    <template v-if="isFashioner">
      <label class="block">
        <span class="block text-xs font-bold text-ink-2 mb-1.5">Bio</span>
        <textarea
          v-model="bio"
          rows="3"
          placeholder="Tell Sewees what you do best"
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
