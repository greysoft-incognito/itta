<template>
  <section class="itta-section">
    <BaseCard ui-key="card:profile-details">
      <q-btn
        flat
        no-caps
        class="full-width itta-profile-detail-row"
        @click="openEditor('photo')"
      >
        <span class="itta-profile-detail-row__main">
          <span class="text-caption text-grey-7">Photo</span>
          <span class="text-body2 text-weight-medium">Edit photo</span>
        </span>
        <span class="itta-profile-detail-row__value">
          <q-avatar size="42px" color="grey-3" text-color="primary">
            <template v-if="profileAvatarUrl">
              <q-img :src="profileAvatarUrl" />
            </template>
            <template v-else>{{ initials }}</template>
          </q-avatar>
        </span>
      </q-btn>

      <q-separator />

      <q-btn
        flat
        no-caps
        class="full-width itta-profile-detail-row"
        @click="openAccountInfo"
      >
        <span class="itta-profile-detail-row__main">
          <span class="text-caption text-grey-7">Account information</span>
          <span class="text-body2 text-weight-medium">{{ accountEmail }}</span>
        </span>
        <q-icon name="chevron_right" size="18px" color="grey-7" />
      </q-btn>

      <q-separator />

      <q-btn
        flat
        no-caps
        class="full-width itta-profile-detail-row"
        @click="openEditor('name')"
      >
        <span class="itta-profile-detail-row__main">
          <span class="text-caption text-grey-7">Name</span>
          <span class="text-body2 text-weight-medium">{{ profileName || '--' }}</span>
        </span>
        <q-icon name="chevron_right" size="18px" color="grey-7" />
      </q-btn>

      <q-separator />

      <q-btn
        flat
        no-caps
        class="full-width itta-profile-detail-row"
        @click="openEditor('gender')"
      >
        <span class="itta-profile-detail-row__main">
          <span class="text-caption text-grey-7">Gender</span>
          <span class="text-body2 text-weight-medium">{{ profileGender || '--' }}</span>
        </span>
        <q-icon name="chevron_right" size="18px" color="grey-7" />
      </q-btn>

      <q-separator />

      <q-btn
        flat
        no-caps
        class="full-width itta-profile-detail-row"
        @click="openEditor('birthday')"
      >
        <span class="itta-profile-detail-row__main">
          <span class="text-caption text-grey-7">Birthday</span>
          <span class="text-body2 text-weight-medium">{{ profileBirthday || '--' }}</span>
        </span>
        <q-icon name="chevron_right" size="18px" color="grey-7" />
      </q-btn>

      <q-separator />

      <q-btn
        flat
        no-caps
        class="full-width itta-profile-detail-row"
        @click="openEditor('countryRegion')"
      >
        <span class="itta-profile-detail-row__main">
          <span class="text-caption text-grey-7">Country/Region</span>
          <span class="text-body2 text-weight-medium">{{ profileCountryRegion || '--' }}</span>
        </span>
        <q-icon name="chevron_right" size="18px" color="grey-7" />
      </q-btn>

      <q-separator />

      <q-btn
        flat
        no-caps
        class="full-width itta-profile-detail-row"
        @click="openMeasurements"
      >
        <span class="itta-profile-detail-row__main">
          <span class="text-caption text-grey-7">Measurements</span>
          <span class="text-body2 text-weight-medium">View</span>
        </span>
        <q-icon name="chevron_right" size="18px" color="grey-7" />
      </q-btn>
      <div class="text-caption text-grey-7 itta-profile-detail-preview">
        {{ measurementPreview }}
      </div>
    </BaseCard>

    <q-dialog v-model="showEditor" position="bottom">
      <q-card class="itta-bottom-sheet" data-ui="modal:profile-edit">
        <q-card-section class="q-pb-sm">
          <div class="text-subtitle2 text-weight-medium">{{ editorTitle }}</div>
        </q-card-section>
        <q-card-section>
          <BaseInput
            v-model="editorValue"
            :label="editorInputLabel"
            :type="editorInputType"
            :autogrow="editorField === 'photo'"
          />
        </q-card-section>
        <q-card-actions align="right">
          <BaseButton type="text" label="Cancel" @click="closeEditor" />
          <BaseButton label="Save" :loading="saving" @click="saveEditor" />
        </q-card-actions>
        <q-card-section v-if="error" class="q-pt-none">
          <RenderError :errors="error" :field="editorField" />
          <RenderError :errors="error" />
        </q-card-section>
      </q-card>
    </q-dialog>
  </section>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import BaseButton from 'components/base/BaseButton.vue';
import BaseCard from 'components/base/BaseCard.vue';
import BaseInput from 'components/base/BaseInput.vue';
import RenderError from 'components/base/RenderError.vue';
import { useAuthStore } from 'src/stores/auth-store';
import { measurementsApi } from 'src/services/api/measurementsApi';
import { profileApi } from 'src/services/api/profileApi';
import { authRequiredMiddleware, useForm, useRequest } from 'src/services/alova';
import type { CustomerProfile } from 'src/types/domain';

type EditableField = 'photo' | 'name' | 'gender' | 'birthday' | 'countryRegion';

interface CustomerProfileDetailsForm {
  id: string;
  name: string;
  location: string;
  email: string;
  avatarUrl: string;
  gender: string;
  birthday: string;
  countryRegion: string;
}

const router = useRouter();
const authStore = useAuthStore();
const profile = ref<Partial<CustomerProfile>>({});
const { data: fetchedProfile } = useRequest(profileApi.fetchCurrentCustomerProfile(), {
  middleware: authRequiredMiddleware,
});
const { data: measurementsResponse } = useRequest(measurementsApi.fetchMeasurements(), {
  middleware: authRequiredMiddleware,
  initialData: [],
});
// eslint-disable-next-line @typescript-eslint/unbound-method
const { send, form, updateForm, loading: saving, error, onSuccess } = useForm(
  (formData: CustomerProfileDetailsForm) => profileApi.updateCustomerProfile(formData),
  {
    middleware: authRequiredMiddleware,
    initialForm: {
      id: '',
      name: '',
      location: '',
      email: '',
      avatarUrl: '',
      gender: '',
      birthday: '',
      countryRegion: '',
    },
  },
);

onSuccess(({ data }) => {
  profile.value = data;
  authStore.updateUser(data);
  showEditor.value = false;
});

watch(fetchedProfile, (nextProfile) => {
  profile.value = nextProfile ?? {
    ...(authStore.user?.id ? { id: authStore.user.id } : {}),
    ...(authStore.user?.name ? { name: authStore.user.name } : {}),
    ...(authStore.user?.email ? { email: authStore.user.email } : {}),
    ...(authStore.user?.location ? { location: authStore.user.location } : {}),
    ...(authStore.user?.avatarUrl ? { avatarUrl: authStore.user.avatarUrl } : {}),
  };
  updateForm({
    id: profile.value.id ?? '',
    name: profile.value.name ?? '',
    location: profile.value.location ?? '',
    email: profile.value.email ?? '',
    avatarUrl: profile.value.avatarUrl ?? '',
    gender: profile.value.gender ?? '',
    birthday: profile.value.birthday ?? '',
    countryRegion: profile.value.countryRegion ?? '',
  });
  if (nextProfile) authStore.updateUser(nextProfile);
}, { immediate: true });

const accountEmail = computed(() => profile.value?.email ?? authStore.user?.email ?? '--');
const profileName = computed(() => profile.value?.name ?? '--');
const profileGender = computed(() => profile.value?.gender ?? '');
const profileBirthday = computed(() => profile.value?.birthday ?? '');
const profileCountryRegion = computed(() => profile.value?.countryRegion ?? '');
const profileAvatarUrl = computed(() => profile.value?.avatarUrl ?? '');
const initials = computed(() =>
  (profileName.value || 'Itta User')
    .split(' ')
    .map((part) => part[0] || '')
    .slice(0, 2)
    .join('')
);

const measurementPreview = computed(() => {
  const values = measurementsResponse.value[0]?.values ?? {};
  const entries = Object.entries(values).slice(0, 3);
  if (!entries.length) return 'No measurements yet.';
  return entries
    .map(([key, value]) => {
      const label = key
        .replace(/_/g, ' ')
        .replace(/\b\w/g, (char) => char.toUpperCase());
      return `${label}: ${String(value)}`;
    })
    .join(' - ');
});

const showEditor = ref(false);
const editorField = ref<EditableField>('name');
const editorValue = ref('');

const editorTitleMap: Record<EditableField, string> = {
  photo: 'Photo',
  name: 'Name',
  gender: 'Gender',
  birthday: 'Birthday',
  countryRegion: 'Country/Region',
};

const editorLabelMap: Record<EditableField, string> = {
  photo: 'Photo URL',
  name: 'Full name',
  gender: 'Gender',
  birthday: 'Birthday',
  countryRegion: 'Country/Region',
};

const editorTitle = computed(() => `Edit ${editorTitleMap[editorField.value]}`);
const editorInputLabel = computed(() => editorLabelMap[editorField.value]);
const editorInputType = computed(() => (editorField.value === 'birthday' ? 'date' : 'text'));

function openAccountInfo() {
  void router.push('/customer/profile/account-information');
}

function openMeasurements() {
  void router.push('/customer/profile/measurements');
}

function openEditor(field: EditableField) {
  editorField.value = field;
  if (field === 'photo') editorValue.value = profileAvatarUrl.value;
  if (field === 'name') editorValue.value = profileName.value === '--' ? '' : profileName.value;
  if (field === 'gender') editorValue.value = profileGender.value;
  if (field === 'birthday') editorValue.value = profileBirthday.value;
  if (field === 'countryRegion') editorValue.value = profileCountryRegion.value;
  showEditor.value = true;
}

function closeEditor() {
  showEditor.value = false;
}

async function saveEditor() {
  const value = editorValue.value.trim();
  if (!profile.value.id) return;

  const payload: CustomerProfileDetailsForm = { ...form.value, id: profile.value.id };
  if (editorField.value === 'photo') payload.avatarUrl = value;
  if (editorField.value === 'name') payload.name = value;
  if (editorField.value === 'gender') payload.gender = value;
  if (editorField.value === 'birthday') payload.birthday = value;
  if (editorField.value === 'countryRegion') payload.countryRegion = value;

  updateForm(payload);
  await send();
}
</script>
