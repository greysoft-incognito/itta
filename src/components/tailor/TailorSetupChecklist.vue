<script setup lang="ts">
// New-tailor setup checklist.
//
// Clients get a three-step onboarding; a tailor was dropped straight onto an
// empty dashboard with no prompt. Worse, the gaps are invisible until they
// cost something: a tailor with no starting price or specialisms is hard for
// clients to find, and one with no payout account can accept and complete a
// job before discovering they can't be paid.
//
// Shows only while something is outstanding, and disappears for good once
// everything is done — it is a setup aid, not permanent furniture.
import { computed } from 'vue';
import { RouterLink } from 'vue-router';
import TIcon from '@/components/tailor/icons/TIcon.vue';
import type { Tailor } from '@/types/domain';

const props = defineProps<{
  tailor: Tailor | null;
  /** True once a payout recipient exists server-side. */
  hasPayoutAccount: boolean;
  /** Designs + catalogs the tailor has published. */
  listingCount: number;
}>();

interface Step {
  key: string;
  label: string;
  hint: string;
  to: string;
  done: boolean;
}

const steps = computed<Step[]>(() => {
  const t = props.tailor;
  return [
    {
      key: 'profile',
      label: 'Finish your profile',
      // These three are what clients browse and filter on; without them a
      // tailor is effectively unlisted.
      hint: 'Add your starting price, what you specialise in, and a short bio.',
      to: '/settings/profile',
      done: Boolean(t && t.startingPrice > 0 && t.specialisms?.length && t.bio?.trim()),
    },
    {
      key: 'listing',
      label: 'Publish your first design',
      hint: 'Clients pick tailors by their work. One design is enough to start.',
      to: '/tailor/listings/designs/new',
      done: props.listingCount > 0,
    },
    {
      key: 'payout',
      label: 'Add your payout account',
      hint: 'Set this up before you take work, so earnings can actually reach you.',
      to: '/tailor/payouts',
      done: props.hasPayoutAccount,
    },
  ];
});

const remaining = computed(() => steps.value.filter((s) => !s.done).length);
const showChecklist = computed(() => remaining.value > 0);
</script>

<template>
  <section v-if="showChecklist" class="px-5 mt-6">
    <div class="tui-card">
      <div class="flex items-center justify-between gap-3 mb-1">
        <h2 class="tui-h2">Set up your shop</h2>
        <span class="tui-chip tui-chip-warn shrink-0 tabular-nums">
          {{ remaining }} left
        </span>
      </div>
      <p class="tui-cap text-tui-mute leading-relaxed mb-3">
        Finish these and clients can find you, judge your work, and pay you.
      </p>

      <ul class="grid gap-2">
        <li v-for="s in steps" :key="s.key">
          <component
            :is="s.done ? 'div' : RouterLink"
            v-bind="s.done ? {} : { to: s.to }"
            :class="[
              'flex items-start gap-3 rounded-xl px-3 py-2.5 border transition-colors',
              s.done
                ? 'border-tui-line bg-tui-panel/60'
                : 'border-tui-line hover:border-tui-accent bg-white',
            ]"
          >
            <span
              :class="[
                'w-6 h-6 rounded-full grid place-items-center shrink-0 mt-0.5',
                s.done ? 'bg-tui-ok/10 text-tui-ok' : 'bg-tui-accent/10 text-tui-accent',
              ]"
            >
              <TIcon :name="s.done ? 'check' : 'chevron-right'" :size="14" />
            </span>
            <span class="min-w-0 flex-1">
              <span
                :class="[
                  'block text-sm leading-5 font-semibold',
                  s.done ? 'text-tui-mute line-through' : 'text-tui-ink',
                ]"
              >
                {{ s.label }}
              </span>
              <span v-if="!s.done" class="block tui-cap text-tui-mute mt-0.5 leading-relaxed">
                {{ s.hint }}
              </span>
            </span>
          </component>
        </li>
      </ul>
    </div>
  </section>
</template>
