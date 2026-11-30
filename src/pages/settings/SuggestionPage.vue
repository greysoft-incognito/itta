<script setup lang="ts">
// Suggestion box, a focused feedback form that files a `suggestion`
// support ticket through the existing supportApi. Split out from the
// Help centre so the profile's "Suggestion" service goes somewhere
// purpose-built instead of a generic page.
import { computed } from 'vue';
import { RouterLink } from 'vue-router';
import TopBar from '@/components/layout/TopBar.vue';
import AppButton from '@/components/ui/AppButton.vue';
import AppInput from '@/components/ui/AppInput.vue';
import { useForm } from '@/services/alova';
import { supportApi } from '@/services/api/support';
import { useUiStore } from '@/stores/ui';

const ui = useUiStore();

const {
  form,
  send,
  loading: submitting,
  onSuccess,
} = useForm(
  (data: { subject: string; message: string }) =>
    supportApi.create({
      kind: 'suggestion',
      subject: data.subject.trim() || undefined,
      message: data.message.trim(),
    }),
  { initialForm: { subject: '', message: '' } },
);

const canSubmit = computed(() => form.value.message.trim().length >= 10 && !submitting.value);

onSuccess(() => {
  ui.toast('Suggestion sent, thank you! We read every one.', 'success');
  form.value.subject = '';
  form.value.message = '';
});

function submit() {
  if (!canSubmit.value) return;
  void send(form.value);
}
</script>

<template>
  <TopBar title="Suggestion box" back-fallback="/client/profile" />

  <section class="page-section px-5 pt-4 pb-5">
    <h1 class="font-display text-xl font-bold text-cui-ink">Help shape Itta</h1>
    <p class="text-sm text-cui-body leading-relaxed mt-1.5">
      A feature you're missing, a flow that annoys you, an idea we haven't thought of, tell us.
      Suggestions go straight to the product team.
    </p>

    <div class="grid gap-4 mt-5">
      <AppInput
        v-model="form.subject"
        label="Title (optional)"
        placeholder="e.g. Let me duplicate a measurement profile"
        autocomplete="off"
      />
      <label class="block">
        <span class="block text-xs font-medium text-cui-body mb-1.5">Your suggestion</span>
        <textarea
          v-model="form.message"
          rows="6"
          maxlength="2000"
          placeholder="What should we build or change, and why would it help you?"
          class="w-full bg-white border border-cui-line rounded-btn px-4 py-3 text-sm text-cui-ink placeholder:text-cui-mute focus:border-cui-accent focus:outline-none"
        />
        <span class="text-xs text-cui-mute mt-1 block">
          {{ form.message.trim().length }} chars · min 10
        </span>
      </label>
      <AppButton variant="primary" :loading="submitting" :disabled="!canSubmit" @click="submit">
        Send suggestion
      </AppButton>
    </div>
  </section>

  <section class="page-section px-5 py-4">
    <p class="text-xs text-cui-mute leading-relaxed">
      Reporting a problem or need help with an order instead?
      <RouterLink to="/settings/support" class="font-semibold text-cui-accent">
        Go to the Help centre</RouterLink
      >. Tickets there get a reply from the support team.
    </p>
  </section>
</template>
