<script setup lang="ts">
// The routed-page slot every role layout shares: RouterView + KeepAlive,
// plus a crash net. Vue replaces a component whose render/setup throws
// with an empty comment node, so one bad card used to leave the whole
// page blank white until a manual reload (user report, 2026-11-14).
//
// Recovery, per URL:
//   1. first crash  → remount the page once (a fresh instance refetches,
//      which is exactly what the manual reload was doing);
//   2. crashes again within the window → show a plain "reload" state
//      instead of a blank screen.
// Errors still propagate to the global handler in main.ts, so the
// technical detail lands in the console as before.
import { onErrorCaptured, reactive, ref, watch, type ComponentPublicInstance } from 'vue';
import { RouterView, useRoute } from 'vue-router';

const route = useRoute();

const RETRY_WINDOW_MS = 10_000;
const retries = reactive<Record<string, number>>({});
const lastCrashAt: Record<string, number> = {};
const failed = ref(false);

function pageKey(fullPath: string): string {
  const n = retries[fullPath];
  return n ? `${fullPath}#retry-${n}` : fullPath;
}

// Only render/setup failures blank a page; a throwing click handler or
// lifecycle hook leaves the DOM intact and is not our business here.
// Dev builds pass a phrase, production builds an error-reference URL
// (#runtime-0 = setup function, #runtime-1 = render function).
function blanksThePage(info: string): boolean {
  return /render function|setup function|#runtime-[01]$/.test(info);
}

// A cached (KeepAlive-deactivated) page can still re-render in the
// background and throw. That must not remount the page the user is
// actually looking at, they would lose whatever they typed.
function inDeactivatedPage(instance: ComponentPublicInstance | null): boolean {
  let i = instance?.$ ?? null;
  while (i) {
    if (i.isDeactivated) return true;
    i = i.parent;
  }
  return false;
}

onErrorCaptured((_err, instance, info) => {
  if (!blanksThePage(info) || inDeactivatedPage(instance)) return;
  const path = route.fullPath;
  const now = Date.now();
  if (now - (lastCrashAt[path] ?? 0) < RETRY_WINDOW_MS) {
    failed.value = true;
  } else {
    retries[path] = (retries[path] ?? 0) + 1;
  }
  lastCrashAt[path] = now;
});

watch(
  () => route.fullPath,
  () => {
    failed.value = false;
  },
);

function reload() {
  window.location.reload();
}
</script>

<template>
  <RouterView v-slot="{ Component, route: slotRoute }">
    <main
      v-if="failed"
      class="min-h-[70vh] grid place-items-center px-8 text-center bg-white"
      role="alert"
    >
      <div>
        <h1 class="text-lg font-bold text-cui-ink">This page didn't load properly</h1>
        <p class="text-sm text-cui-body mt-2">
          Something went wrong while showing it. Reload to try again.
        </p>
        <button type="button" class="itta-btn itta-btn-primary mt-5" @click="reload">
          Reload page
        </button>
      </div>
    </main>
    <!-- Cache every visited URL so navigating away and back preserves
         scroll, fetched lists, and form state. Keyed by fullPath so
         distinct URLs each get their own cached instance. Max 20 bounds
         memory. -->
    <KeepAlive v-else :max="20">
      <component :is="Component" :key="pageKey(slotRoute.fullPath)" />
    </KeepAlive>
  </RouterView>
</template>
