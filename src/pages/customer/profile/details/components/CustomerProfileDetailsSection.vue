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
          <BaseButton label="Save" @click="saveEditor" />
        </q-card-actions>
      </q-card>
    </q-dialog>
  </section>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import BaseButton from 'components/base/BaseButton.vue';
import BaseCard from 'components/base/BaseCard.vue';
import BaseInput from 'components/base/BaseInput.vue';
import { useAuthStore } from 'src/stores/auth-store';
import { useMeasurementsStore } from 'src/stores/measurements-store';
import { useProfileStore } from 'src/stores/profile-store';

type EditableField = 'photo' | 'name' | 'gender' | 'birthday' | 'countryRegion';

const router = useRouter();
const authStore = useAuthStore();
const profileStore = useProfileStore();
const measurementsStore = useMeasurementsStore();

profileStore.ensureCustomerProfile(authStore.user);

const profile = computed(() => profileStore.customerProfile);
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
  const values = measurementsStore.measurements[0]?.values ?? {};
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

function saveEditor() {
  if (!profileStore.customerProfile) return;
  const value = editorValue.value.trim();
  if (editorField.value === 'photo') profileStore.customerProfile.avatarUrl = value;
  if (editorField.value === 'name') profileStore.customerProfile.name = value;
  if (editorField.value === 'gender') profileStore.customerProfile.gender = value;
  if (editorField.value === 'birthday') profileStore.customerProfile.birthday = value;
  if (editorField.value === 'countryRegion') profileStore.customerProfile.countryRegion = value;
  showEditor.value = false;
}
</script>
