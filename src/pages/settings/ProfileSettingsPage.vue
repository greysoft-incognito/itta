<script setup lang="ts">
// Role-aware editable profile fields. Lives under /settings/profile.
// Previously embedded inside the Tailor Profile page; moved here as part of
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
import { contentPrefFromToggle } from '@/utils/content-pref';
import type { Tailor, Client, Seller, Gender, ContentGenderPref } from '@/types/domain';
import { toastUserError } from '@/utils/user-error';

const auth = useAuthStore();
const ui = useUiStore();
const { track } = useGamificationTracker();

// Avatar files upload through the dedicated /me/avatar endpoint (axios/multipart);
// PhotoUploader calls this and stores the returned media, never a data URL.
function uploadAvatar(file: File): Promise<{ id: string; url: string }> {
  return Promise.resolve(avatarApi.upload(file));
}

const { send: saveProfile } = useRequest(
  (payload: UpdateProfilePayload) => profilesApi.update(payload),
  { immediate: false },
);

const isTailor = computed(() => auth.role === 'tailor');
const isClient = computed(() => auth.role === 'client');
const isSeller = computed(() => auth.role === 'seller');
const dirty = ref(false);
const saving = ref(false);

// Both roles
const name = ref('');
const location = ref('');
const avatarImages = ref<string[]>([]); // single-image uploader

// Client-only
const gender = ref<Gender | ''>('');
const contentGender = ref<ContentGenderPref>('all');
// Computed toggle on top of contentGender: ON = show everything; OFF = bias
// to the user's gender. Users whose gender is unset or 'other' have no
// opposite to filter, for them the toggle is read-only ON.
const showAllGenders = computed({
  get: () => contentGender.value === 'all',
  set: (v: boolean) => {
    contentGender.value = contentPrefFromToggle(v, gender.value || undefined);
    markDirty();
  },
});
const showAllToggleDisabled = computed(() => !gender.value || gender.value === 'other');

// Public handle (tailors and sellers): /tailors/@handle or /sellers/@handle.
const handle = ref('');
const categoriesInput = ref('');
const handleError = computed(() =>
  handle.value && !/^[a-z0-9][a-z0-9_.-]{2,29}$/.test(handle.value)
    ? '3–30 lowercase letters, numbers, dots, dashes or underscores'
    : '',
);

// Seller-only (bio below is shared with tailors)
const businessName = ref('');

// Tailor-only
const bio = ref('');
const startingPrice = ref('');
const specialismsInput = ref('');
const tailorType = ref<NonNullable<Tailor['tailorType']> | ''>('');

const tailorTypes: { key: NonNullable<Tailor['tailorType']>; label: string }[] = [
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
  if (isClient.value) {
    const c = auth.user as Client;
    gender.value = c.gender ?? '';
    contentGender.value = c.contentGender ?? 'all';
  }
  if (isTailor.value) {
    const f = auth.user as Tailor;
    bio.value = f.bio ?? '';
    startingPrice.value = String(f.startingPrice ?? '');
    specialismsInput.value = f.specialisms.join(', ');
    tailorType.value = f.tailorType ?? '';
    handle.value = f.username ?? '';
  }
  if (isSeller.value) {
    const s = auth.user as Seller;
    businessName.value = s.businessName ?? '';
    handle.value = s.username ?? '';
    bio.value = s.bio ?? '';
    categoriesInput.value = (s.categories ?? []).join(', ');
  }
});

function markDirty() {
  dirty.value = true;
}

async function save() {
  if (!auth.user || saving.value) return;
  if ((isTailor.value || isSeller.value) && handleError.value) {
    ui.toast('Fix your handle first', 'error');
    return;
  }
  saving.value = true;
  try {
    // The avatar is already uploaded on selection (PhotoUploader → /me/avatar);
    // here we persist the text fields, then re-pull the session so everything
    // (name/location/bio/avatar) reflects the server.
    const payload: UpdateProfilePayload = {
      name: name.value.trim() || undefined,
      location: location.value.trim() || undefined,
    };
    if (isClient.value) {
      payload.gender = gender.value || undefined;
      payload.contentGender = contentGender.value;
    }
    if (isTailor.value) {
      payload.bio = bio.value;
      if (tailorType.value) payload.tailorType = tailorType.value;
      payload.username = handle.value.trim() || undefined;
      // Empty clears the starting price; otherwise send the number.
      const n = Number(startingPrice.value);
      payload.startingPrice = startingPrice.value.trim() && n > 0 ? n : null;
      payload.specialisms = specialismsInput.value
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
    }

    if (isSeller.value) {
      payload.businessName = businessName.value.trim() || undefined;
      payload.username = handle.value.trim() || undefined;
      payload.bio = bio.value;
      payload.categories = categoriesInput.value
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
    toastUserError(ui, e, 'Could not update profile');
  } finally {
    saving.value = false;
  }
}

const startingPriceHint = computed(() => {
  const n = Number(startingPrice.value);
  if (!n || !isTailor.value) return '';
  const f = auth.user as Client | Tailor;
  const tailor = f as Tailor;
  return `Clients see "${formatNaira(n || tailor.startingPrice, { compact: true })}+" on your cards`;
});
</script>

<template>
  <TopBar title="Profile" back-fallback="/settings">
    <template #action>
      <button
        type="button"
        class="text-xs font-bold text-cui-accent disabled:opacity-40 disabled:cursor-not-allowed"
        :disabled="!dirty || saving"
        @click="save"
      >
        Save
      </button>
    </template>
  </TopBar>

  <section v-if="auth.user" class="px-5 py-5 grid gap-4 bg-white">
    <!-- Avatar -->
    <div>
      <span class="block text-xs font-bold text-cui-body mb-1.5">Avatar</span>
      <PhotoUploader
        v-model="avatarImages"
        :max="1"
        kind="avatar"
        :uploader="uploadAvatar"
        @update:model-value="markDirty"
      />
    </div>

    <!-- Name -->
    <AppInput
      v-model="name"
      label="Display name"
      placeholder="Your name"
      @update:model-value="markDirty"
    />

    <!-- Location -->
    <AppInput
      v-model="location"
      label="Location"
      placeholder="e.g. Lekki, Lagos"
      @update:model-value="markDirty"
    />

    <!-- Client-only: gender + content preference -->
    <template v-if="isClient">
      <div>
        <span class="block text-xs font-bold text-cui-body mb-1.5">Gender</span>
        <div class="grid grid-cols-3 gap-2">
          <button
            v-for="opt in ['female', 'male', 'other'] as Gender[]"
            :key="opt"
            type="button"
            :class="[
              'py-2.5 rounded-btn border text-xs font-bold capitalize transition-colors',
              gender === opt
                ? 'border-cui-accent bg-cui-accent/5 text-cui-accent'
                : 'border-cui-line text-cui-body hover:bg-cui-panel',
            ]"
            @click="
              gender = opt;
              markDirty();
            "
          >
            {{ opt }}
          </button>
        </div>
      </div>

      <div>
        <label
          :class="[
            'flex items-center gap-3 rounded-card border bg-white px-4 py-3',
            showAllToggleDisabled ? 'border-cui-line opacity-70' : 'border-cui-line cursor-pointer',
          ]"
        >
          <div class="flex-1 min-w-0">
            <span class="block text-sm font-bold text-cui-ink">Show all genders</span>
            <span class="block text-[11px] text-cui-mute mt-0.5 leading-relaxed">
              <template v-if="showAllToggleDisabled">
                Set your gender above to filter discovery to it. Unisex content always shows.
              </template>
              <template v-else-if="showAllGenders">
                Showing every audience. Toggle off to see
                {{ gender === 'female' ? "women's" : "men's" }} items only, unisex still shows.
              </template>
              <template v-else>
                Biased to {{ gender === 'female' ? "women's" : "men's" }} items. Unisex items always
                show.
              </template>
            </span>
          </div>
          <input
            type="checkbox"
            class="sr-only peer"
            :checked="showAllGenders"
            :disabled="showAllToggleDisabled"
            @change="showAllGenders = ($event.target as HTMLInputElement).checked"
          />
          <span
            class="w-10 h-6 rounded-full bg-cui-line peer-checked:bg-cui-accent transition-colors relative shrink-0"
          >
            <span
              class="absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform"
              :class="showAllGenders ? 'translate-x-4' : 'translate-x-0'"
            />
          </span>
        </label>
      </div>
    </template>

    <!-- Tailor-only fields -->
    <template v-if="isTailor">
      <div>
        <span class="block text-xs font-bold text-cui-body mb-1.5">I am a…</span>
        <div class="flex flex-wrap gap-2">
          <button
            v-for="t in tailorTypes"
            :key="t.key"
            type="button"
            :class="[
              'px-3.5 py-2 rounded-full text-sm font-semibold border transition-colors',
              tailorType === t.key
                ? 'border-cui-accent bg-cui-accent text-white'
                : 'border-cui-line text-cui-body hover:bg-cui-panel',
            ]"
            @click="
              tailorType = t.key;
              markDirty();
            "
          >
            {{ t.label }}
          </button>
        </div>
      </div>

      <label class="block">
        <span class="block text-xs font-bold text-cui-body mb-1.5">Bio</span>
        <textarea
          v-model="bio"
          rows="3"
          placeholder="Tell Clients what you do best"
          class="w-full bg-white border-[1.5px] border-cui-line rounded-btn px-4 py-3 text-sm text-cui-ink placeholder:text-cui-mute focus:border-cui-accent focus:outline-none focus:ring-[3px] focus:ring-cui-accent/20"
          @input="markDirty"
        />
      </label>

      <AppInput
        v-model="handle"
        label="Profile handle"
        placeholder="yourname"
        :hint="handle ? `Your profile lives at /tailors/@${handle}` : undefined"
        :error="handleError"
        @update:model-value="
          handle = $event.toLowerCase();
          markDirty();
        "
      />

      <AppInput
        v-model="specialismsInput"
        label="Specialisations (comma-separated)"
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

    <!-- Seller-only fields -->
    <template v-if="isSeller">
      <AppInput
        v-model="businessName"
        label="Business name"
        placeholder="Your store's name"
        @update:model-value="markDirty"
      />

      <AppInput
        v-model="handle"
        label="Store handle"
        placeholder="yourstore"
        :hint="handle ? `Your store lives at /sellers/@${handle}` : undefined"
        :error="handleError"
        @update:model-value="
          handle = $event.toLowerCase();
          markDirty();
        "
      />

      <label class="block">
        <span class="block text-xs font-bold text-cui-body mb-1.5">Bio</span>
        <textarea
          v-model="bio"
          rows="3"
          placeholder="Tell shoppers what you sell"
          class="w-full bg-white border-[1.5px] border-cui-line rounded-btn px-4 py-3 text-sm text-cui-ink placeholder:text-cui-mute focus:border-cui-accent focus:outline-none focus:ring-[3px] focus:ring-cui-accent/20"
          @input="markDirty"
        />
      </label>

      <AppInput
        v-model="categoriesInput"
        label="Categories (comma-separated)"
        placeholder="Fabrics, Accessories, Ready-to-wear"
        @update:model-value="markDirty"
      />
    </template>

    <AppButton variant="gold" :disabled="!dirty" :loading="saving" class="mt-2" @click="save">
      Save changes
    </AppButton>
  </section>

  <main v-else class="min-h-[60vh] grid place-items-center text-cui-mute">Not signed in.</main>
</template>
