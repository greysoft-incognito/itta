<template>
  <q-page class="itta-page">
    <section class="itta-section">
      <BaseCard ui-key="card:account-information">
        <div class="text-subtitle1 text-weight-medium">Account information</div>
        <div class="q-gutter-sm q-mt-md">
          <BaseInput v-model="form.email" label="Email" />
          <BaseInput v-model="form.phone" label="Phone" />
          <RenderError :errors="error" field="email" />
          <RenderError :errors="error" field="phone" />
          <RenderError :errors="error" />
          <BaseButton label="Save account info" :loading="loading" @click="save" />
        </div>
      </BaseCard>

      <BaseCard ui-key="card:active-sessions" class="q-mt-sm">
        <div class="row items-center justify-between">
          <div class="text-subtitle1 text-weight-medium">Active sessions</div>
          <q-spinner v-if="sessionsLoading" size="18px" color="primary" />
        </div>
        <div v-if="sessions.length" class="q-mt-sm">
          <div v-for="(session, index) in sessions" :key="session.id">
            <div class="row items-start justify-between q-py-sm">
              <div>
                <div class="text-body2 text-weight-medium">{{ session.name }}</div>
                <div class="text-caption text-grey-7">
                  {{
                    [session.browser, session.os].filter(Boolean).join(' · ') || 'Unknown device'
                  }}
                </div>
                <div class="text-caption text-grey-7">Last active {{ session.lastActiveAt }}</div>
              </div>
              <q-badge
                v-if="session.isCurrentDevice"
                color="primary"
                text-color="white"
                label="Current"
              />
            </div>
            <q-separator v-if="index < sessions.length - 1" />
          </div>
        </div>
        <div v-else class="text-caption text-grey-7 q-mt-sm">No active sessions found.</div>
      </BaseCard>
    </section>
  </q-page>
</template>

<script setup lang="ts">
import { watch } from 'vue';
import { useQuasar } from 'quasar';
import BaseButton from 'components/base/BaseButton.vue';
import BaseCard from 'components/base/BaseCard.vue';
import BaseInput from 'components/base/BaseInput.vue';
import RenderError from 'components/base/RenderError.vue';
import { authApi, type ActiveSession } from 'src/services/api/authApi';
import { authRequiredMiddleware, useForm, useRequest } from 'src/services/alova';
import { useAuthStore } from 'src/stores/auth-store';

interface AccountInformationForm {
  email: string;
  phone: string;
}

const authStore = useAuthStore();
const $q = useQuasar();

const { send, form, loading, error, updateForm, onSuccess } = useForm(
  (formData: AccountInformationForm) => authApi.updateUser(authStore.user?.id ?? '', formData),
  {
    middleware: authRequiredMiddleware,
    initialForm: {
      email: authStore.user?.email ?? '',
      phone: authStore.user?.phone ?? '',
    },
  },
);

onSuccess(({ data }) => {
  authStore.updateUser(data);
  $q.notify({
    message: 'Account information updated',
    color: 'positive',
    textColor: 'white',
    position: 'bottom',
  });
});

const { data: sessions, loading: sessionsLoading } = useRequest(authApi.devices(), {
  middleware: authRequiredMiddleware,
  initialData: [] as ActiveSession[],
});

watch(
  () => authStore.user,
  (user) => {
    updateForm({
      email: user?.email ?? '',
      phone: user?.phone ?? '',
    });
  },
  { immediate: true },
);

async function save() {
  if (!authStore.user?.id) return;
  await send();
}
</script>
