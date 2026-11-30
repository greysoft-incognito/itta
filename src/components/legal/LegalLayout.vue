<script setup lang="ts">
/**
 * Shared chrome for the public documents (`/privacy`, `/terms` and the
 * developer references under `/developers`).
 *
 * These two pages are read as a pair — often one after the other, by the same
 * app-store reviewer — so they share one layout rather than each carrying a
 * copy of the prose styles and the contents-rail logic that would drift apart.
 *
 * The responsive behaviour is the reason this exists at all: the rest of the
 * app is a mobile shell with no `md:`/`lg:` breakpoints, and is gated behind a
 * "come back on mobile" screen above 1024px. A legal document is the one surface
 * people open on a laptop, print, and forward to a lawyer, so it gets a real
 * desktop layout — a reading column held to a sane measure, and a sticky
 * contents rail once there is room for one.
 */
import { onMounted, onUnmounted, ref } from 'vue';
import { RouterLink } from 'vue-router';

import AppLogo from '@/components/ui/AppLogo.vue';
import { LEGAL_ENTITY, type LegalSection } from '@/data/legal-entity';

const props = withDefaults(
  defineProps<{
    title: string;
    /** Human-readable effective date, e.g. "11 September 2026". */
    effective: string;
    /** The word before the date. Legal documents are "Effective", references "Updated". */
    dateLabel?: string;
    /** One line under the date saying what the document covers. */
    scope: string;
    sections: LegalSection[];
  }>(),
  { dateLabel: 'Effective' },
);

const active = ref<string>(props.sections[0]?.id ?? '');
let observer: IntersectionObserver | null = null;

onMounted(() => {
  // Highlight the section being read. Guarded because the rail only exists on
  // wide viewports and IntersectionObserver is absent in some embedded webviews.
  if (typeof IntersectionObserver === 'undefined') return;

  observer = new IntersectionObserver(
    (entries) => {
      const visible = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
      if (visible) active.value = visible.target.id;
    },
    { rootMargin: '-96px 0px -70% 0px', threshold: 0 },
  );

  for (const section of props.sections) {
    const el = document.getElementById(section.id);
    if (el) observer.observe(el);
  }
});

onUnmounted(() => observer?.disconnect());
</script>

<template>
  <div class="min-h-screen bg-white text-cui-body">
    <!-- Deliberately not the app chrome: someone arriving from an app-store
         listing or a lawyer's inbox has no account and no bottom nav. -->
    <header class="border-b border-cui-line">
      <div class="flex items-center justify-between max-w-6xl gap-4 px-5 py-5 mx-auto md:px-8">
        <RouterLink to="/" class="flex items-center gap-2 shrink-0">
          <AppLogo :height="30" />
          <span class="sr-only">Itta home</span>
        </RouterLink>
        <nav class="flex items-center gap-5 shrink-0 text-[13px] font-semibold">
          <RouterLink to="/terms" class="text-cui-mute hover:text-cui-ink">Terms</RouterLink>
          <RouterLink to="/privacy" class="text-cui-mute hover:text-cui-ink">Privacy</RouterLink>
          <RouterLink to="/" class="text-cui-accent hover:underline">Back to Itta</RouterLink>
        </nav>
      </div>
    </header>

    <div class="max-w-6xl px-5 mx-auto md:px-8">
      <div class="pt-10 pb-8 border-b md:pt-14 md:pb-10 border-cui-line">
        <h1 class="text-3xl font-bold tracking-tight md:text-5xl text-cui-ink">{{ title }}</h1>
        <p class="mt-3 text-sm md:text-base text-cui-mute">
          {{ dateLabel }} {{ effective }} · {{ scope }}
        </p>
      </div>

      <!-- Below `lg` the contents rail is dropped entirely rather than stacked:
           a table of contents sitting above a long document is an obstacle on a
           phone, not a convenience. -->
      <div class="lg:grid lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-12">
        <nav aria-label="Contents" class="hidden py-10 lg:block">
          <div class="sticky top-10">
            <div class="text-[11px] font-bold uppercase tracking-wider text-cui-mute mb-3">
              Contents
            </div>
            <ul class="space-y-1.5">
              <li v-for="section in sections" :key="section.id">
                <a
                  :href="`#${section.id}`"
                  :class="[
                    'block text-[13px] leading-snug transition-colors',
                    active === section.id
                      ? 'text-cui-accent font-semibold'
                      : 'text-cui-mute hover:text-cui-ink',
                  ]"
                >
                  {{ section.title }}
                </a>
              </li>
            </ul>
          </div>
        </nav>

        <!-- `max-w-[68ch]` keeps the measure readable on a wide monitor; without
             it the text runs the full viewport width and is hard to track line
             to line. -->
        <main class="py-10 md:py-12 max-w-[68ch] policy">
          <slot />
        </main>
      </div>
    </div>

    <footer class="mt-8 border-t border-cui-line">
      <div
        class="flex flex-wrap items-center justify-between max-w-6xl gap-3 px-5 py-6 mx-auto md:px-8"
      >
        <span class="text-[12px] text-cui-mute">
          &copy; {{ new Date().getFullYear() }} {{ LEGAL_ENTITY.legalName }}
        </span>
        <div class="flex items-center gap-4 text-[12px] font-semibold">
          <RouterLink to="/terms" class="text-cui-accent hover:underline">Terms</RouterLink>
          <RouterLink to="/privacy" class="text-cui-accent hover:underline">Privacy</RouterLink>
        </div>
      </div>
    </footer>
  </div>
</template>

<style scoped>
/* Scoped to `.policy` so the document gets real prose rhythm without pulling in
   a typography plugin or repeating utility classes on hundreds of elements. */
.policy :deep(section) {
  scroll-margin-top: 5rem;
}

.policy :deep(section + section) {
  margin-top: 2.5rem;
}

.policy :deep(h2) {
  font-size: 1.25rem;
  line-height: 1.75rem;
  font-weight: 700;
  color: #0f172a;
  letter-spacing: -0.01em;
  margin-bottom: 0.75rem;
}

.policy :deep(h3) {
  font-size: 0.9375rem;
  line-height: 1.375rem;
  font-weight: 700;
  color: #0f172a;
  margin-top: 1.5rem;
  margin-bottom: 0.5rem;
}

.policy :deep(p),
.policy :deep(li) {
  font-size: 0.9375rem;
  line-height: 1.7;
  color: #475569;
}

.policy :deep(p + p),
.policy :deep(ul + p),
.policy :deep(p + ul),
.policy :deep(ol + p),
.policy :deep(p + ol) {
  margin-top: 0.875rem;
}

.policy :deep(ul),
.policy :deep(ol) {
  margin-top: 0.75rem;
  padding-left: 1.25rem;
}

.policy :deep(ul) {
  list-style: disc;
}

.policy :deep(ol) {
  list-style: decimal;
}

.policy :deep(li + li) {
  margin-top: 0.5rem;
}

.policy :deep(strong) {
  color: #0f172a;
  font-weight: 600;
}

.policy :deep(a) {
  color: #4f46e5;
  font-weight: 600;
}

.policy :deep(a:hover) {
  text-decoration: underline;
}

/* A callout for the handful of statements a user genuinely needs to not miss —
   used sparingly, or it stops meaning anything. */
.policy :deep(.note) {
  margin-top: 1rem;
  padding: 0.875rem 1rem;
  border-left: 3px solid #4f46e5;
  background: #f8fafc;
  border-radius: 0 0.5rem 0.5rem 0;
}

.policy :deep(.note p) {
  margin-top: 0;
}

@media (min-width: 1024px) {
  .policy :deep(h2) {
    font-size: 1.5rem;
    line-height: 2rem;
  }

  .policy :deep(p),
  .policy :deep(li) {
    font-size: 1rem;
  }

  .policy :deep(section + section) {
    margin-top: 3rem;
  }
}

/* Code samples and endpoint tables in the developer references. */
.policy :deep(code) {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 0.85em;
  color: #3730a3;
  background: #eef2ff;
  padding: 0.1rem 0.35rem;
  border-radius: 0.25rem;
}

.policy :deep(pre) {
  margin-top: 0.875rem;
  padding: 1rem 1.125rem;
  background: #0f172a;
  border-radius: 0.75rem;
  overflow-x: auto;
}

.policy :deep(pre + *),
.policy :deep(.table-wrap + *) {
  margin-top: 0.875rem;
}

.policy :deep(pre code) {
  display: block;
  padding: 0;
  background: none;
  color: #e2e8f0;
  font-size: 0.8125rem;
  line-height: 1.6;
  white-space: pre;
}

.policy :deep(.table-wrap) {
  margin-top: 0.875rem;
  overflow-x: auto;
}

.policy :deep(table) {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.875rem;
}

.policy :deep(th) {
  text-align: left;
  font-size: 0.6875rem;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: #64748b;
  padding: 0.5rem 0.75rem 0.5rem 0;
  border-bottom: 1px solid #e2e8f0;
}

.policy :deep(td) {
  padding: 0.625rem 0.75rem 0.625rem 0;
  border-bottom: 1px solid #e2e8f0;
  vertical-align: top;
  color: #475569;
  line-height: 1.55;
}

.policy :deep(td code) {
  white-space: nowrap;
}

/* A legal document gets printed and filed. Drop the furniture, use the page. */
@media print {
  .policy {
    max-width: none;
  }
}
</style>
