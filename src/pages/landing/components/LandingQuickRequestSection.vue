<template>
  <section class="itta-section itta-quick-request-section">
    <div class="itta-quick-request">
      <div class="itta-quick-request__intro">
        <div class="itta-section-kicker">Service shortcut</div>
        <div class="text-h6 text-weight-bold">
          Start a tailored order from one image, one tag, or one idea.
        </div>
        <div class="text-body2 text-grey-7 q-mt-sm">
          This is where Itta stops behaving like a normal catalog and starts behaving like a real fashion service layer.
        </div>

        <div class="itta-quick-request__steps">
          <div v-for="item in steps" :key="item.title" class="itta-quick-request__step">
            <div class="itta-quick-request__step-icon">
              <q-icon :name="item.icon" size="18px" />
            </div>
            <div>
              <div class="text-body2 text-weight-medium">{{ item.title }}</div>
              <div class="text-caption text-grey-7">{{ item.text }}</div>
            </div>
          </div>
        </div>
      </div>

      <BaseCard
        title="Sew Me This"
        subtitle="Public teaser form"
        ui-key="card:quick-request"
        class="itta-quick-request__card"
      >
        <div class="text-caption text-grey-7">
          Upload one reference or paste a design tag to start a request.
        </div>
        <MediaUploader class="q-mt-sm" :multiple="false" @update:files="setFiles" />
        <BaseInput v-model="tag" label="Paste design tag" class="q-mt-sm" />
        <div class="row q-gutter-sm q-mt-sm">
          <BaseButton label="Continue" type="primary" @click="goToContinue" />
          <BaseButton v-if="!isAuthenticated" label="Sign in" type="ghost" @click="goToAuth" />
        </div>
      </BaseCard>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import BaseButton from 'components/base/BaseButton.vue';
import BaseCard from 'components/base/BaseCard.vue';
import BaseInput from 'components/base/BaseInput.vue';
import MediaUploader from 'components/base/MediaUploader.vue';
import { useAuthStore } from 'src/stores/auth-store';

const router = useRouter();
const authStore = useAuthStore();
const tag = ref('');
const isAuthenticated = computed(() => authStore.isAuthenticated);
const steps = [
  {
    icon: 'add_photo_alternate',
    title: 'Drop inspiration',
    text: 'Use a saved image, a screenshot, or a design tag.',
  },
  {
    icon: 'gavel',
    title: 'Receive bids',
    text: 'Compare pricing, turnaround, and maker confidence.',
  },
  {
    icon: 'monitoring',
    title: 'Track the job',
    text: 'Follow progress until fitting and final delivery.',
  },
];

function setFiles() {
  // public teaser only
}

function goToAuth() {
  void router.push('/auth');
}

function goToContinue() {
  if (!authStore.isAuthenticated) {
    void router.push('/auth');
    return;
  }
  if (authStore.role === 'fashioneer') {
    void router.push('/fashioneer/requests');
    return;
  }
  void router.push('/customer/sew-request');
}
</script>
