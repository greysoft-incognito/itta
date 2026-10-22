<script setup lang="ts">
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import AppButton from '@/components/ui/AppButton.vue';
import Icon from '@/components/icons/Icon.vue';
import { useMeasurementsStore } from '@/stores/measurements';
import { useAuthStore } from '@/stores/auth';
import { useUiStore } from '@/stores/ui';
import { toastUserError } from '@/utils/user-error';

const router = useRouter();
const measurements = useMeasurementsStore();
const auth = useAuthStore();
const ui = useUiStore();

const step = ref(1);
const total = 3;
const profileLabel = ref('Current');
const creating = ref(false);

async function startMeasuring() {
  if (creating.value) return;
  creating.value = true;
  try {
    await measurements.load();
    let p = measurements.defaultProfile;
    if (!p) p = await measurements.create(profileLabel.value || 'Current');
    await router.replace(`/client/profile/measurements/${p.id}`);
  } catch (err) {
    // Without this the button just stopped spinning and nothing happened:
    // the rejection escaped to the global handler, which is console-only.
    // A user-initiated action must always say what became of it.
    toastUserError(
      ui,
      err,
      "Couldn't open your measurements. Please try again.",
      'onboarding:start',
    );
  } finally {
    creating.value = false;
  }
}

async function skipForNow() {
  await router.replace(auth.dashboardPath());
}
</script>

<template>
  <main class="min-h-screen flex flex-col bg-white">
    <!-- Progress -->
    <div class="flex gap-1 px-5 pt-12">
      <div
        v-for="i in total"
        :key="i"
        :class="['flex-1 h-[3px] rounded-sm', i <= step ? 'bg-cui-accent' : 'bg-cui-line']"
      />
    </div>

    <!-- Step 1: welcome -->
    <section v-if="step === 1" class="px-5 pt-10 pb-6 flex-1">
      <div class="text-xs font-medium text-cui-accent tracking-wide mb-1.5">WELCOME TO ITTA</div>
      <h1 class="font-display text-3xl text-cui-ink leading-tight flex items-center gap-2">
        <span>Hi {{ (auth.user?.name ?? 'there').split(' ')[0] }}</span>
        <Icon name="wave" :size="28" class="text-cui-accent" />
      </h1>
      <p class="text-sm text-cui-body mt-3 leading-relaxed">
        Itta connects you with bespoke tailors across Nigeria. To make every sew request feel
        effortless, we'll save your measurements once, then attach them to every order
        automatically.
      </p>

      <div class="grid gap-3 mt-8">
        <article class="itta-card p-4 flex items-start gap-3">
          <div
            class="w-10 h-10 rounded-[14px] bg-cui-accent/10 grid place-items-center flex-shrink-0"
          >
            <svg
              viewBox="0 0 24 24"
              class="w-5 h-5 stroke-cui-accent fill-none"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <rect x="3" y="9" width="18" height="6" rx="1" />
              <line x1="7" y1="11" x2="7" y2="13" />
              <line x1="11" y1="11" x2="11" y2="13" />
              <line x1="15" y1="11" x2="15" y2="13" />
            </svg>
          </div>
          <div>
            <div class="text-sm font-bold text-cui-ink">Measure once. Sew anywhere.</div>
            <p class="text-[12px] text-cui-mute mt-0.5 leading-relaxed">
              Save your body, bust, waist, hip, sleeve, inseam, and it auto-attaches to every tailor
              you book.
            </p>
          </div>
        </article>
        <article class="itta-card p-4 flex items-start gap-3">
          <div class="w-10 h-10 rounded-[14px] bg-cui-ok/10 grid place-items-center flex-shrink-0">
            <svg
              viewBox="0 0 24 24"
              class="w-5 h-5 stroke-cui-ok fill-none"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <rect x="3" y="3" width="18" height="18" rx="2" />
              <path d="M3 9h18M9 21V9" />
            </svg>
          </div>
          <div>
            <div class="text-sm font-bold text-cui-ink">Track every stitch.</div>
            <p class="text-[12px] text-cui-mute mt-0.5 leading-relaxed">
              7 milestones from accepted to delivered. Photos from the tailor at each stage.
            </p>
          </div>
        </article>
      </div>
    </section>

    <!-- Step 2: explain measurement system -->
    <section v-else-if="step === 2" class="px-5 pt-10 pb-6 flex-1">
      <div class="text-xs font-medium text-cui-accent tracking-wide mb-1.5">
        YOUR BODY, DIGITISED
      </div>
      <h1 class="font-display text-3xl text-cui-ink leading-tight">Tap to measure</h1>
      <p class="text-sm text-cui-body mt-3 leading-relaxed">
        On the next screen you'll see a mannequin. Tap any zone, shoulder, bust, waist, hip, sleeve,
        inseam, to enter the value. We accept either centimetres or inches.
      </p>

      <div class="mt-8 bg-cui-panel rounded-card p-5 text-center">
        <div class="grid place-items-center mb-3 text-cui-accent">
          <Icon name="ruler-corner" :size="56" />
        </div>
        <div class="text-sm font-bold text-cui-ink">Don't have a tape measure handy?</div>
        <p class="text-[12px] text-cui-mute mt-1.5 leading-relaxed">
          That's fine, save what you know, fill in the rest later. Tailors can ask you for missing
          pieces if needed.
        </p>
      </div>

      <label class="block mt-6">
        <span class="block text-xs font-bold text-cui-body mb-1.5">Name this profile</span>
        <input
          v-model="profileLabel"
          type="text"
          class="w-full h-12 px-4 bg-white border-[1.5px] border-cui-line rounded-btn text-base text-cui-ink font-medium focus:border-cui-accent focus:outline-none focus:ring-[3px] focus:ring-cui-accent/20"
          placeholder="Current"
        />
        <span class="text-[11px] text-cui-mute mt-1 block">
          You can save multiple, e.g. "Current", "Formal wear", "After workouts"
        </span>
      </label>
    </section>

    <!-- Step 3: ready -->
    <section v-else class="px-5 pt-10 pb-6 flex-1">
      <div class="text-xs font-medium text-cui-accent tracking-wide mb-1.5">YOU'RE READY</div>
      <h1 class="font-display text-3xl text-cui-ink leading-tight">Let's set your measurements</h1>
      <p class="text-sm text-cui-body mt-3 leading-relaxed">
        About to drop you into the mannequin. Tap any zone, fill in your number, save. The progress
        bar at the bottom shows how far you've got.
      </p>

      <div class="mt-8 grid gap-2.5">
        <div class="flex items-center gap-3 bg-cui-accent/10 rounded-card px-4 py-3">
          <Icon name="bolt" :size="24" class="text-cui-accent" />
          <div class="flex-1 text-xs text-cui-body">
            <strong class="text-cui-ink">2 to 3 minutes</strong> for all six zones.
          </div>
        </div>
        <div class="flex items-center gap-3 bg-cui-ok/10 rounded-card px-4 py-3">
          <Icon name="refresh" :size="24" class="text-cui-ok" />
          <div class="flex-1 text-[12px] text-cui-ok">
            You can <strong class="text-cui-ink">edit anytime</strong> from your profile.
          </div>
        </div>
        <div class="flex items-center gap-3 bg-cui-panel rounded-card px-4 py-3">
          <Icon name="lock" :size="24" class="text-cui-accent" />
          <div class="flex-1 text-xs text-cui-body">
            Only <strong class="text-cui-ink">your booked tailor</strong> sees your measurements.
          </div>
        </div>
      </div>
    </section>

    <!-- CTAs -->
    <div class="px-5 pb-7 pt-2">
      <AppButton v-if="step < total" variant="primary" @click="step++">Continue</AppButton>
      <AppButton v-else variant="gold" :loading="creating" @click="startMeasuring">
        Start measuring →
      </AppButton>
      <button
        type="button"
        class="block w-full text-center text-sm font-bold text-cui-mute mt-3 py-2"
        @click="skipForNow"
      >
        Skip for now
      </button>
    </div>
  </main>
</template>
