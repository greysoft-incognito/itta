<template>
  <section class="itta-section">
    <div class="text-subtitle1 text-weight-medium">Storefront profile</div>
    <div class="q-mt-md q-gutter-sm">
      <BaseInput v-model="form.name" label="Brand name" />
      <BaseInput v-model="form.location" label="Location" />
      <BaseInput v-model="form.serviceInfo" label="Service info" type="textarea" autogrow />
      <RenderError :errors="error" />
      <BaseButton label="Save changes" :loading="loading" @click="save" />
      <BaseButton type="ghost" label="Log out" @click="logout" />
    </div>
  </section>
</template>

<script setup lang="ts">
import { watch } from 'vue';
import { useRouter } from 'vue-router';
import { useQuasar } from 'quasar';
import BaseButton from 'components/base/BaseButton.vue';
import BaseInput from 'components/base/BaseInput.vue';
import RenderError from 'components/base/RenderError.vue';
import { profileApi } from 'src/services/api/profileApi';
import { authRequiredMiddleware, useForm } from 'src/services/alova';
import { useAuthStore } from 'src/stores/auth-store';
import type { FashioneerProfile } from 'src/types/domain';

interface FashioneerProfileForm {
  id: string;
  name: string;
  location: string;
  serviceInfo: string;
}

const preForm = defineModel<{
  profile?: FashioneerProfile | undefined;
}>();

const authStore = useAuthStore();
const router = useRouter();
const $q = useQuasar();

// eslint-disable-next-line @typescript-eslint/unbound-method
const { send, form, loading, error, updateForm, onSuccess } = useForm(
  (formData: FashioneerProfileForm) => profileApi.updateFashioneerProfile(formData),
  {
    middleware: authRequiredMiddleware,
    initialForm: {
      id: preForm.value?.profile?.id ?? authStore.user?.id ?? '',
      name: preForm.value?.profile?.name ?? authStore.user?.name ?? '',
      location: preForm.value?.profile?.location ?? authStore.user?.location ?? '',
      serviceInfo: preForm.value?.profile?.serviceInfo ?? '',
    },
  },
);

onSuccess(({ data }) => {
  authStore.updateUser(data);
  $q.notify({
    message: 'Storefront profile updated',
    color: 'positive',
    textColor: 'white',
    position: 'bottom',
  });
});

watch(
  () => preForm.value?.profile,
  (nextProfile) => {
    updateForm({
      id: nextProfile?.id ?? authStore.user?.id ?? '',
      name: nextProfile?.name ?? authStore.user?.name ?? '',
      location: nextProfile?.location ?? authStore.user?.location ?? '',
      serviceInfo: nextProfile?.serviceInfo ?? '',
    });
  },
  { immediate: true },
);

async function save() {
  if (!form.value.id) return;
  await send();
}

function logout() {
  authStore.logout();
  void router.push('/');
}
</script>
