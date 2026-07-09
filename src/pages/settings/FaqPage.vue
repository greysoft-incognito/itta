<script setup lang="ts">
// Q&A — curated answers to the questions support actually gets, grouped
// by topic, with an escape hatch into the Help center ticket flow for
// anything not covered. Static content by design: it renders instantly
// and works offline; the ticket system handles the long tail.
import { ref } from 'vue';
import { RouterLink } from 'vue-router';
import TopBar from '@/components/layout/TopBar.vue';

interface Faq {
  q: string;
  a: string;
}
interface FaqGroup {
  title: string;
  items: Faq[];
}

const GROUPS: FaqGroup[] = [
  {
    title: 'Orders & payments',
    items: [
      {
        q: 'When is my money released to the tailor?',
        a: 'Payment is held in escrow when you place the order and only released to the tailor after you confirm delivery. If something goes wrong you can open a dispute from the order page and Itta mediates.',
      },
      {
        q: 'What is the hard-stop date?',
        a: "It's the latest delivery date you'll accept, set when you accept a bid. Delivery after it counts as a breach — it hurts the tailor's reliability score and unlocks the dispute option. Tailors can request an extension before it passes.",
      },
      {
        q: 'Can I cancel an order?',
        a: 'Marketplace purchases can be cancelled while they are awaiting payment. Tailoring orders in progress are handled through the order page — message the tailor first, and use a dispute if you cannot agree.',
      },
    ],
  },
  {
    title: 'Measurements & the scan',
    items: [
      {
        q: 'How accurate is the photo scan?',
        a: 'The scan estimates your measurements from a full-body photo and marks each value Estimated or Verify. Treat them as a starting point — confirm or adjust each one before sending a sew request; tailors only see values you have saved.',
      },
      {
        q: 'Why are some scanned values rejected?',
        a: 'Every zone has an expected range (e.g. shoulder width 30–65 cm). Values outside it are skipped rather than saved, so a bad photo cannot poison your profile. Enter those zones manually.',
      },
      {
        q: 'Can I keep more than one measurement profile?',
        a: 'Yes — create as many as you need (everyday wear, formal, shapewear…). Your default profile is attached automatically to every sew request; you can switch it per request.',
      },
    ],
  },
  {
    title: 'Rentals',
    items: [
      {
        q: 'How does the rental deposit work?',
        a: 'The deposit is held, not spent. It returns to you within 48 hours of a clean return. If the item comes back damaged the vendor can open a claim against it — you can accept or dispute it.',
      },
      {
        q: 'What happens if I return late?',
        a: 'Past the end date the booking shows as overdue. Return as soon as possible — after 48 hours the vendor can open a damage claim against your deposit.',
      },
    ],
  },
  {
    title: 'Coins, tiers & verification',
    items: [
      {
        q: 'What are coins and how do I earn them?',
        a: 'Coins are Itta’s reward currency — earned through quests (daily, weekly, milestones), streaks, and inviting friends. Spend them in the Coin store on boosts and perks. They have no cash value.',
      },
      {
        q: 'How do tiers work?',
        a: 'XP from real activity (orders, completed profiles) moves you up the tier ladder. XP is never lost, and higher tiers unlock perks. Some tiers also have maintenance gates shown on the Rewards page.',
      },
      {
        q: 'Why should I verify (KYC)?',
        a: 'Verification unlocks payouts, premium designs and Pro listings, and gives everyone you transact with confidence. Tier 1 is NIN + selfie and takes about two minutes.',
      },
    ],
  },
];

// Single-open accordion per group feels too restrictive — any row toggles
// independently, keyed by group/item index.
const open = ref<Set<string>>(new Set());
function toggle(key: string) {
  const next = new Set(open.value);
  if (next.has(key)) next.delete(key);
  else next.add(key);
  open.value = next;
}
</script>

<template>
  <TopBar title="Q&A" back-fallback="/client/profile" />

  <section v-for="(group, gi) in GROUPS" :key="group.title" class="page-section">
    <h2 class="px-5 pt-4 pb-1.5 text-xs font-semibold text-cui-mute tracking-wide uppercase">
      {{ group.title }}
    </h2>
    <div class="fade-divide-y">
      <div v-for="(item, ii) in group.items" :key="item.q">
        <button
          type="button"
          class="w-full px-5 py-3.5 flex items-center gap-3 text-left hover:bg-cui-panel transition-colors"
          :aria-expanded="open.has(`${gi}-${ii}`)"
          @click="toggle(`${gi}-${ii}`)"
        >
          <span class="flex-1 text-sm font-semibold text-cui-ink leading-snug">{{ item.q }}</span>
          <svg
            viewBox="0 0 24 24"
            :class="[
              'w-4 h-4 stroke-cui-mute fill-none shrink-0 transition-transform',
              open.has(`${gi}-${ii}`) && 'rotate-180',
            ]"
            stroke-width="2.5"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <polyline points="6 9 12 15 18 9" />
          </svg>
        </button>
        <p
          v-if="open.has(`${gi}-${ii}`)"
          class="px-5 pb-4 -mt-1 text-sm text-cui-body leading-relaxed"
        >
          {{ item.a }}
        </p>
      </div>
    </div>
  </section>

  <!-- Escape hatch into the ticket flow -->
  <section class="page-section px-5 py-5 text-center">
    <p class="text-sm text-cui-body">Didn't find your answer?</p>
    <RouterLink
      to="/settings/support"
      class="inline-flex mt-3 px-5 py-2.5 rounded-full bg-cui-accent text-white text-sm font-bold hover:bg-cui-accent-deep transition-colors"
    >
      Ask in the Help center
    </RouterLink>
  </section>

  <div class="h-6" />
</template>
