<script setup lang="ts">
import { ref } from 'vue';
import { useRouter, RouterLink } from 'vue-router';
import TopBar from '@/components/layout/TopBar.vue';
import AppButton from '@/components/ui/AppButton.vue';
import type { UserRole } from '@/types/domain';

const router = useRouter();
const selected = ref<UserRole | null>(null);

function pick(role: UserRole) {
  selected.value = role;
}

function next() {
  if (!selected.value) return;
  void router.push({ path: '/auth/register', query: { role: selected.value } });
}
</script>

<template>
  <TopBar title="Get started" back-fallback="/" />

  <section class="px-5 pt-2 pb-4">
    <div class="text-[10px] font-bold text-gold tracking-wider">STEP 1 OF 2</div>
    <h1 class="font-display text-2xl text-ink-1 mt-1">Which side of Itta are you on?</h1>
    <p class="text-sm text-ink-2 mt-2 leading-relaxed">
      Itta is built for two people. Tell us who you are so we can show you the right tools.
    </p>
  </section>

  <section class="px-5 pb-4 grid gap-3">
    <button
      type="button"
      :class="[
        'text-left bg-white border-[1.5px] rounded-card p-5 transition-all',
        selected === 'sewee'
          ? 'border-navy-1 ring-2 ring-navy-1/10'
          : 'border-line hover:border-gold',
      ]"
      @click="pick('sewee')"
    >
      <div class="flex items-start gap-4">
        <div class="w-12 h-12 rounded-[14px] bg-gold-light grid place-items-center flex-shrink-0">
          <svg
            viewBox="0 0 24 24"
            class="w-6 h-6 stroke-gold-dark fill-none"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" />
            <circle cx="12" cy="7" r="4" />
          </svg>
        </div>
        <div class="flex-1 min-w-0">
          <div class="font-display text-lg font-bold text-ink-1">I'm a Sewee</div>
          <p class="text-sm text-ink-2 mt-1 leading-relaxed">
            I want custom clothes made. I'll save my measurements and find fashioners.
          </p>
        </div>
        <span
          :class="[
            'w-6 h-6 rounded-full border-2 grid place-items-center flex-shrink-0 mt-0.5',
            selected === 'sewee' ? 'bg-navy-1 border-navy-1' : 'border-line',
          ]"
        >
          <svg
            v-if="selected === 'sewee'"
            viewBox="0 0 24 24"
            class="w-3 h-3 stroke-white fill-none"
            stroke-width="3"
            stroke-linecap="round"
          >
            <polyline points="20 6 9 17 4 12" />
          </svg>
        </span>
      </div>
    </button>

    <button
      type="button"
      :class="[
        'text-left bg-white border-[1.5px] rounded-card p-5 transition-all',
        selected === 'fashioner'
          ? 'border-navy-1 ring-2 ring-navy-1/10'
          : 'border-line hover:border-gold',
      ]"
      @click="pick('fashioner')"
    >
      <div class="flex items-start gap-4">
        <div class="w-12 h-12 rounded-[14px] bg-teal-light grid place-items-center flex-shrink-0">
          <svg
            viewBox="0 0 24 24"
            class="w-6 h-6 stroke-teal fill-none"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path
              d="M14.7 6.3a1 1 0 000 1.4l1.6 1.6a1 1 0 001.4 0l3.77-3.77a6 6 0 01-7.94 7.94l-6.91 6.91a2.12 2.12 0 01-3-3l6.91-6.91a6 6 0 017.94-7.94l-3.76 3.76z"
            />
          </svg>
        </div>
        <div class="flex-1 min-w-0">
          <div class="font-display text-lg font-bold text-ink-1">I'm a Fashioner</div>
          <p class="text-sm text-ink-2 mt-1 leading-relaxed">
            I'm a tailor or designer. I want jobs, a portfolio, and a way to manage orders.
          </p>
        </div>
        <span
          :class="[
            'w-6 h-6 rounded-full border-2 grid place-items-center flex-shrink-0 mt-0.5',
            selected === 'fashioner' ? 'bg-navy-1 border-navy-1' : 'border-line',
          ]"
        >
          <svg
            v-if="selected === 'fashioner'"
            viewBox="0 0 24 24"
            class="w-3 h-3 stroke-white fill-none"
            stroke-width="3"
            stroke-linecap="round"
          >
            <polyline points="20 6 9 17 4 12" />
          </svg>
        </span>
      </div>
    </button>
  </section>

  <div
    class="mt-auto sticky bottom-0 px-5 pb-7 pt-4 bg-gradient-to-t from-white via-white/95 to-transparent"
  >
    <AppButton variant="primary" :disabled="!selected" @click="next">Continue</AppButton>
    <div class="text-center text-xs text-ink-3 mt-3">
      Already have an account?
      <RouterLink to="/auth/login" class="text-navy-1 font-bold ml-1">Log in</RouterLink>
    </div>
  </div>
</template>
