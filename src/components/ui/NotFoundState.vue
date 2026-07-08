<script setup lang="ts">
// Shared "this thing wasn't found" empty state with escape routes.
// Replaces the dozen bare `<main>Tailor not found.</main>` dead-ends
// scattered across detail pages, which left the user stranded with no
// way back. Even in production a backend 404 / stale link can land
// here, so the page must always offer somewhere to go next.
//
// Defaults to "Take me home" + "Go back" actions. The home target is
// role-aware via the auth store. Callers can override the primary CTA
// (e.g. a market product 404 sends users back to /marketplace instead
// of home).
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from '@/stores/auth';

interface Props {
  /**
   * Built-in glyph for the empty illustration. Picks the icon that
   * best matches the resource type so the page reads at a glance.
   */
  icon?:
    | 'orders'
    | 'posts'
    | 'market'
    | 'design'
    | 'tailor'
    | 'rental'
    | 'collection'
    | 'generic';
  /** Big-text headline. Defaults to a generic "Not found". */
  title?: string;
  /** Supporting copy. Defaults to a generic recovery hint. */
  body?: string;
  /**
   * Primary CTA. Routes to the given path. Defaults to the user's
   * dashboard (role-aware via `auth.dashboardPath()`). Pass a string
   * like `/marketplace` to land somewhere specific.
   */
  primary?: { label: string; to: string };
  /** Hide the "Go back" secondary CTA. Defaults to false (back is shown). */
  hideBack?: boolean;
}
const props = withDefaults(defineProps<Props>(), {
  icon: 'generic',
  title: 'We couldn\'t find that',
  body: "The link might be old, or this item may have been removed. Here are a few ways back.",
  hideBack: false,
});

const router = useRouter();
const auth = useAuthStore();

const primaryAction = computed(() => {
  if (props.primary) return props.primary;
  return { label: 'Take me home', to: auth.dashboardPath() || '/' };
});

function goPrimary() {
  void router.replace(primaryAction.value.to);
}

function goBack() {
  if (window.history.length > 1) router.back();
  else void router.replace(auth.dashboardPath() || '/');
}
</script>

<template>
  <main class="min-h-[70vh] grid place-items-center px-6 bg-white">
    <div class="max-w-xs w-full text-center">
      <div class="w-24 h-24 mx-auto rounded-full bg-cui-panel grid place-items-center mb-5">
        <svg
          viewBox="0 0 48 48"
          class="w-12 h-12 fill-none stroke-cui-mute"
          stroke-width="1.5"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <template v-if="icon === 'orders'">
            <rect x="6" y="6" width="36" height="36" rx="3" />
            <path d="M6 18 L42 18 M18 42 L18 18" />
            <circle cx="34" cy="30" r="3" />
          </template>
          <template v-else-if="icon === 'posts'">
            <path
              d="M42 30 a4 4 0 0 1 -4 4 H14 l-8 8 V10 a4 4 0 0 1 4 -4 h28 a4 4 0 0 1 4 4 z"
            />
            <line x1="14" y1="16" x2="34" y2="16" />
            <line x1="14" y1="24" x2="28" y2="24" />
          </template>
          <template v-else-if="icon === 'market'">
            <path d="M6 14 L42 14 L38 38 a4 4 0 0 1 -4 4 H14 a4 4 0 0 1 -4 -4 z" />
            <path d="M16 14 a8 8 0 0 1 16 0" />
          </template>
          <template v-else-if="icon === 'design'">
            <path d="M14 6 L34 6 L42 16 V42 a4 4 0 0 1 -4 4 H10 a4 4 0 0 1 -4 -4 V10 a4 4 0 0 1 4 -4 z" />
            <circle cx="24" cy="26" r="6" />
          </template>
          <template v-else-if="icon === 'tailor'">
            <circle cx="24" cy="18" r="8" />
            <path d="M8 42 a16 16 0 0 1 32 0" />
          </template>
          <template v-else-if="icon === 'rental'">
            <rect x="6" y="10" width="36" height="32" rx="3" />
            <path d="M6 20 L42 20" />
            <path d="M16 6 L16 14 M32 6 L32 14" />
          </template>
          <template v-else-if="icon === 'collection'">
            <rect x="8" y="8" width="32" height="32" rx="3" />
            <path d="M8 20 L40 20 M20 8 L20 40" />
          </template>
          <template v-else>
            <circle cx="24" cy="24" r="18" />
            <line x1="24" y1="14" x2="24" y2="26" />
            <circle cx="24" cy="34" r="1.5" fill="currentColor" />
          </template>
        </svg>
      </div>
      <h1 class="text-base font-bold text-cui-ink">{{ title }}</h1>
      <p class="text-sm text-cui-body leading-relaxed mt-2">{{ body }}</p>
      <div class="flex flex-col gap-2 mt-6">
        <button
          type="button"
          class="w-full bg-cui-accent text-white text-sm font-semibold rounded-btn px-5 py-3 hover:bg-cui-accent-deep transition-colors"
          @click="goPrimary"
        >
          {{ primaryAction.label }}
        </button>
        <button
          v-if="!hideBack"
          type="button"
          class="w-full text-sm font-semibold text-cui-body hover:text-cui-ink transition-colors py-2"
          @click="goBack"
        >
          Go back
        </button>
      </div>
    </div>
  </main>
</template>
