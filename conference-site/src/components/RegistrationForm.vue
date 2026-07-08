<script setup>
// Registration form, client-side validated, writes to Firebase, then shows
// a premium success confirmation (never an alert). Field tokens + error
// states are ported from the itta `.tui-input` language.
import { reactive, ref } from 'vue';
import {
  ATTENDANCE_MODES,
  ATTENDEE_TYPES,
  SESSION_BATCHES,
  HEARD_SOURCES,
  EVENT,
  labelFor,
} from '@/data/event.js';
import { addRegistration, isFirebaseConfigured } from '@/firebase.js';

const form = reactive({
  fullName: '',
  email: '',
  phone: '',
  attendanceMode: '',
  attendeeType: '',
  business: '',
  city: '',
  sessionBatch: '',
  heardSource: '',
});

const errors = reactive({});
const touched = reactive({});

// 'idle' | 'submitting' | 'success' | 'error'
const status = ref('idle');
const submitError = ref('');
// The session batch the system auto-assigned on the last successful submit.
const assignedBatch = ref('');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateField(name) {
  const v = String(form[name] ?? '').trim();
  switch (name) {
    case 'fullName':
      return v ? '' : 'Please enter your full name.';
    case 'email':
      if (!v) return 'Please enter your email.';
      return EMAIL_RE.test(v) ? '' : 'That doesn’t look like a valid email.';
    case 'phone':
      if (!v) return 'Please enter your phone number.';
      return v.replace(/[^\d]/g, '').length >= 7
        ? ''
        : 'Please enter a valid phone number.';
    case 'attendanceMode':
      return v ? '' : 'Please choose how you’ll attend.';
    case 'attendeeType':
      return v ? '' : 'Please choose what best describes you.';
    case 'city':
      return v ? '' : 'Please enter your city.';
    case 'sessionBatch':
      return v ? '' : 'Please pick a session batch.';
    default:
      return ''; // business + heardSource are optional
  }
}

const REQUIRED = [
  'fullName',
  'email',
  'phone',
  'attendanceMode',
  'attendeeType',
  'city',
  'sessionBatch',
];

function onBlur(name) {
  touched[name] = true;
  errors[name] = validateField(name);
}

function validateAll() {
  let ok = true;
  for (const name of REQUIRED) {
    touched[name] = true;
    const msg = validateField(name);
    errors[name] = msg;
    if (msg) ok = false;
  }
  return ok;
}

async function onSubmit() {
  submitError.value = '';
  if (!validateAll()) {
    // Focus the first invalid field for keyboard + a11y.
    const first = REQUIRED.find((n) => errors[n]);
    if (first) document.getElementById(`f-${first}`)?.focus();
    return;
  }

  if (!isFirebaseConfigured) {
    status.value = 'error';
    submitError.value =
      'Registration isn’t connected yet. The organiser still needs to add Firebase keys (see SETUP.md).';
    return;
  }

  status.value = 'submitting';
  try {
    const res = await addRegistration({
      fullName: form.fullName.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      attendanceMode: form.attendanceMode,
      attendeeType: form.attendeeType,
      business: form.business.trim(),
      city: form.city.trim(),
      sessionBatch: form.sessionBatch,
      heardSource: form.heardSource,
    });
    assignedBatch.value = res.sessionBatch;
    status.value = 'success';
    // Bring the confirmation into view on mobile.
    document.getElementById('register')?.scrollIntoView({ behavior: 'smooth' });
  } catch (e) {
    status.value = 'error';
    if (e?.code === 'duplicate') {
      submitError.value =
        'This email or phone number is already registered. You’re already on the list.';
    } else {
      submitError.value =
        'Something went wrong saving your registration. Please try again.';
      // eslint-disable-next-line no-console
      console.error(e);
    }
  }
}

function resetForm() {
  Object.keys(form).forEach((k) => (form[k] = ''));
  Object.keys(errors).forEach((k) => (errors[k] = ''));
  Object.keys(touched).forEach((k) => (touched[k] = false));
  status.value = 'idle';
  submitError.value = '';
  assignedBatch.value = '';
}
</script>

<template>
  <section id="register" class="section mx-auto max-w-2xl scroll-mt-20">
    <!-- SUCCESS ------------------------------------------------------------->
    <div v-if="status === 'success'" class="card p-8 text-center animate-fade-up sm:p-12">
      <span
        class="mx-auto grid h-16 w-16 place-items-center rounded-full bg-ok/10 text-ok"
      >
        <svg
          class="h-8 w-8"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2.2"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path d="M20 6L9 17l-5-5" />
        </svg>
      </span>
      <h2 class="t-display mt-6">You’re on the list 🎉</h2>
      <p class="t-body-lg mx-auto mt-3 max-w-md">
        Thanks, {{ form.fullName.split(' ')[0] || 'there' }}, your seat at the
        {{ EVENT.name }} is reserved. We’ve noted your details and will email
        you the joining info closer to
        <span class="font-semibold text-ink">{{ EVENT.dateLabel }}</span>.
      </p>
      <div
        v-if="assignedBatch"
        class="mx-auto mt-5 inline-flex flex-col items-center gap-1 rounded-card bg-surface px-6 py-4"
      >
        <span class="t-cap">Your session</span>
        <span class="t-sub font-semibold">{{ labelFor(SESSION_BATCHES, assignedBatch) }}</span>
      </div>
      <div class="mt-8">
        <button type="button" class="btn btn-secondary btn-md" @click="resetForm">
          Register someone else
        </button>
      </div>
    </div>

    <!-- FORM ---------------------------------------------------------------->
    <div v-else>
      <div class="mx-auto mb-10 max-w-xl text-center">
        <p class="t-eyebrow mb-3">Reserve your seat</p>
        <h2 class="t-display-lg">Register to attend</h2>
        <p class="t-body-lg mx-auto mt-4 max-w-md">
          Join us in person in Kaduna or live online. Seats are limited, so tell
          us a little about you to reserve your place. It takes under a minute.
        </p>
      </div>

      <form class="card space-y-5 p-6 sm:p-8" novalidate @submit.prevent="onSubmit">
        <!-- Full name -->
        <div>
          <label for="f-fullName" class="field-label">Full name</label>
          <div class="field" :class="{ 'has-error': touched.fullName && errors.fullName }">
            <input
              id="f-fullName"
              v-model="form.fullName"
              type="text"
              autocomplete="name"
              placeholder="Ada Okafor"
              @blur="onBlur('fullName')"
            />
          </div>
          <p v-if="touched.fullName && errors.fullName" class="field-error">
            {{ errors.fullName }}
          </p>
        </div>

        <!-- Email + Phone -->
        <div class="grid gap-5 sm:grid-cols-2">
          <div>
            <label for="f-email" class="field-label">Email</label>
            <div class="field" :class="{ 'has-error': touched.email && errors.email }">
              <input
                id="f-email"
                v-model="form.email"
                type="email"
                autocomplete="email"
                inputmode="email"
                placeholder="ada@example.com"
                @blur="onBlur('email')"
              />
            </div>
            <p v-if="touched.email && errors.email" class="field-error">
              {{ errors.email }}
            </p>
          </div>
          <div>
            <label for="f-phone" class="field-label">Phone</label>
            <div class="field" :class="{ 'has-error': touched.phone && errors.phone }">
              <input
                id="f-phone"
                v-model="form.phone"
                type="tel"
                autocomplete="tel"
                inputmode="tel"
                placeholder="+234 800 000 0000"
                @blur="onBlur('phone')"
              />
            </div>
            <p v-if="touched.phone && errors.phone" class="field-error">
              {{ errors.phone }}
            </p>
          </div>
        </div>

        <!-- Attendance mode (radio cards) -->
        <fieldset>
          <legend class="field-label">How will you attend?</legend>
          <div class="grid gap-2 sm:grid-cols-2">
            <label
              v-for="m in ATTENDANCE_MODES"
              :key="m.value"
              class="flex cursor-pointer items-center gap-2 rounded-btn border p-3 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent/40"
              :class="
                form.attendanceMode === m.value
                  ? 'border-accent bg-accent/[0.06]'
                  : 'border-line hover:bg-surface'
              "
            >
              <input
                type="radio"
                name="attendanceMode"
                class="sr-only"
                :value="m.value"
                v-model="form.attendanceMode"
                @change="onBlur('attendanceMode')"
              />
              <span
                class="grid shrink-0 place-items-center rounded-full border-2 transition-colors"
                :class="form.attendanceMode === m.value ? 'border-accent' : 'border-line'"
                style="height: 18px; width: 18px"
              >
                <span
                  v-if="form.attendanceMode === m.value"
                  class="h-2 w-2 rounded-full bg-accent"
                ></span>
              </span>
              <span
                class="text-sm font-semibold leading-tight"
                :class="form.attendanceMode === m.value ? 'text-ink' : 'text-body'"
              >
                {{ m.label }}
              </span>
            </label>
          </div>
          <p v-if="touched.attendanceMode && errors.attendanceMode" class="field-error">
            {{ errors.attendanceMode }}
          </p>
        </fieldset>

        <!-- Attendee type (radio cards) -->
        <fieldset>
          <legend class="field-label">What best describes you?</legend>
          <div class="grid gap-2 sm:grid-cols-2">
            <label
              v-for="t in ATTENDEE_TYPES"
              :key="t.value"
              class="flex cursor-pointer items-center gap-2 rounded-btn border p-3 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent/40"
              :class="
                form.attendeeType === t.value
                  ? 'border-accent bg-accent/[0.06]'
                  : 'border-line hover:bg-surface'
              "
            >
              <input
                type="radio"
                name="attendeeType"
                class="sr-only"
                :value="t.value"
                v-model="form.attendeeType"
                @change="onBlur('attendeeType')"
              />
              <span
                class="grid shrink-0 place-items-center rounded-full border-2 transition-colors"
                :class="form.attendeeType === t.value ? 'border-accent' : 'border-line'"
                style="height: 18px; width: 18px"
              >
                <span
                  v-if="form.attendeeType === t.value"
                  class="h-2 w-2 rounded-full bg-accent"
                ></span>
              </span>
              <span
                class="text-sm font-semibold leading-tight"
                :class="form.attendeeType === t.value ? 'text-ink' : 'text-body'"
              >
                {{ t.label }}
              </span>
            </label>
          </div>
          <p v-if="touched.attendeeType && errors.attendeeType" class="field-error">
            {{ errors.attendeeType }}
          </p>
        </fieldset>

        <!-- Business + City -->
        <div class="grid gap-5 sm:grid-cols-2">
          <div>
            <label for="f-business" class="field-label">
              Business / brand name
              <span class="font-normal text-mute">(optional)</span>
            </label>
            <div class="field">
              <input
                id="f-business"
                v-model="form.business"
                type="text"
                autocomplete="organization"
                placeholder="Atelier Ada"
              />
            </div>
          </div>
          <div>
            <label for="f-city" class="field-label">City</label>
            <div class="field" :class="{ 'has-error': touched.city && errors.city }">
              <input
                id="f-city"
                v-model="form.city"
                type="text"
                autocomplete="address-level2"
                placeholder="Lagos"
                @blur="onBlur('city')"
              />
            </div>
            <p v-if="touched.city && errors.city" class="field-error">
              {{ errors.city }}
            </p>
          </div>
        </div>

        <!-- Session slot — the attendee chooses which window they'll attend. -->
        <fieldset>
          <legend class="field-label">Pick your session slot</legend>
          <div class="grid gap-2 sm:grid-cols-3">
            <label
              v-for="b in SESSION_BATCHES"
              :key="b.value"
              class="flex cursor-pointer items-center gap-2 rounded-btn border p-3 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent/40"
              :class="
                form.sessionBatch === b.value
                  ? 'border-accent bg-accent/[0.06]'
                  : 'border-line hover:bg-surface'
              "
            >
              <input
                type="radio"
                name="sessionBatch"
                class="sr-only"
                :value="b.value"
                v-model="form.sessionBatch"
                @change="onBlur('sessionBatch')"
              />
              <span
                class="grid shrink-0 place-items-center rounded-full border-2 transition-colors"
                :class="form.sessionBatch === b.value ? 'border-accent' : 'border-line'"
                style="height: 18px; width: 18px"
              >
                <span
                  v-if="form.sessionBatch === b.value"
                  class="h-2 w-2 rounded-full bg-accent"
                ></span>
              </span>
              <span
                class="text-sm font-semibold leading-tight"
                :class="form.sessionBatch === b.value ? 'text-ink' : 'text-body'"
              >
                {{ b.label }}
              </span>
            </label>
          </div>
          <p v-if="touched.sessionBatch && errors.sessionBatch" class="field-error">
            {{ errors.sessionBatch }}
          </p>
        </fieldset>

        <!-- Heard source -->
        <div>
          <label for="f-heardSource" class="field-label">
            How did you hear about us?
            <span class="font-normal text-mute">(optional)</span>
          </label>
          <div class="field">
            <select id="f-heardSource" v-model="form.heardSource">
              <option value="" disabled>Pick one</option>
              <option v-for="s in HEARD_SOURCES" :key="s.value" :value="s.value">
                {{ s.label }}
              </option>
            </select>
          </div>
        </div>

        <!-- Submit error banner -->
        <p
          v-if="status === 'error' && submitError"
          class="flex items-start gap-2 rounded-btn bg-err/[0.06] px-4 py-3 text-sm font-medium text-err"
        >
          <svg
            class="mt-0.5 h-4 w-4 shrink-0"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="9" />
            <path d="M12 8v5M12 16h.01" stroke-linecap="round" />
          </svg>
          {{ submitError }}
        </p>

        <button
          type="submit"
          class="btn btn-primary btn-lg w-full shadow-glow"
          :disabled="status === 'submitting'"
        >
          <span v-if="status === 'submitting'" class="spin"></span>
          {{ status === 'submitting' ? 'Reserving your seat…' : 'Complete registration' }}
        </button>

        <p class="t-cap text-center">
          Free to attend · We’ll only use your details for the event.
        </p>
      </form>
    </div>
  </section>
</template>
