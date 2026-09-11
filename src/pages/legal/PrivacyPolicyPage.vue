<script setup lang="ts">
/**
 * Public privacy policy.
 *
 * Reachable without an account at `/privacy` — app stores require a policy URL
 * that works for someone who has never signed in, and the register screen links
 * here before an account exists.
 *
 * Two deliberate choices:
 *
 * 1. **It is desktop-first-capable.** The rest of the app is a mobile shell with
 *    no `md:`/`lg:` breakpoints at all; a legal document is the one surface
 *    people read on a laptop, print, and send to a lawyer. So this page has its
 *    own responsive layout — a reading column that stays at a sane measure, and
 *    a sticky contents rail once there is room for one.
 *
 * 2. **The data practices below are drawn from what the code actually does**,
 *    not from a template. The retention windows, the deletion behaviour and the
 *    measurement rules are the real ones. Anything this repo cannot know — the
 *    registered entity, its address, the regulator filing — lives in `ENTITY`
 *    below and is business input, in the same spirit as the note on the About
 *    page: the frontend does not invent legal copy.
 */
import { computed, onMounted, onUnmounted, ref } from 'vue';
import { RouterLink } from 'vue-router';

import AppLogo from '@/components/ui/AppLogo.vue';

/**
 * ⚠ BUSINESS INPUT — confirm before relying on this page legally.
 *
 * A privacy notice has to identify the data controller and give a working
 * contact route; under the NDPA those are requirements, not decoration. These
 * are the only values on this page that engineering cannot verify, so they are
 * gathered here rather than scattered through the copy.
 */
const ENTITY = {
  /** Registered company name, e.g. "Itta Technologies Limited". */
  legalName: 'Itta',
  /** Registered address. Empty renders nothing rather than a placeholder. */
  address: '',
  /** Monitored mailbox for privacy requests. */
  privacyEmail: 'privacy@itta.ng',
  /** Data Protection Officer, where one is appointed. */
  dpoEmail: '',
  /** NDPC data-controller registration number, once filed. */
  ndpcRegistration: '',
};

const EFFECTIVE = '11 September 2026';

interface Section {
  id: string;
  title: string;
}

const sections: Section[] = [
  { id: 'summary', title: 'The short version' },
  { id: 'who', title: 'Who this notice is from' },
  { id: 'collect', title: 'What we collect' },
  { id: 'measurements', title: 'Your measurements' },
  { id: 'photos', title: 'Photos and the body scan' },
  { id: 'use', title: 'How we use it' },
  { id: 'sharing', title: 'Who we share it with' },
  { id: 'rights', title: 'Your rights' },
  { id: 'retention', title: 'How long we keep it' },
  { id: 'security', title: 'How we protect it' },
  { id: 'children', title: 'Children' },
  { id: 'changes', title: 'Changes to this notice' },
  { id: 'contact', title: 'Contact us' },
];

const active = ref<string>(sections[0].id);
let observer: IntersectionObserver | null = null;

onMounted(() => {
  // Highlight the section currently being read in the contents rail. Guarded
  // because the rail only exists on wide viewports and IntersectionObserver is
  // absent in some embedded webviews.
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

  for (const section of sections) {
    const el = document.getElementById(section.id);
    if (el) observer.observe(el);
  }
});

onUnmounted(() => observer?.disconnect());

const contactLine = computed(() => ENTITY.dpoEmail || ENTITY.privacyEmail);
</script>

<template>
  <div class="min-h-screen bg-white text-cui-body">
    <!-- Masthead. Deliberately not the app chrome: someone arriving from an app
         store listing or a lawyer's inbox has no account and no bottom nav. -->
    <header class="border-b border-cui-line">
      <div class="mx-auto max-w-6xl px-5 md:px-8 py-5 flex items-center justify-between gap-4">
        <RouterLink to="/" class="flex items-center gap-2 shrink-0">
          <AppLogo :height="30" />
          <span class="sr-only">Itta home</span>
        </RouterLink>
        <RouterLink
          to="/"
          class="text-[13px] font-semibold text-cui-accent hover:underline shrink-0"
        >
          Back to Itta
        </RouterLink>
      </div>
    </header>

    <div class="mx-auto max-w-6xl px-5 md:px-8">
      <!-- Title block -->
      <div class="pt-10 pb-8 md:pt-14 md:pb-10 border-b border-cui-line">
        <h1 class="text-3xl md:text-5xl font-bold text-cui-ink tracking-tight">Privacy Policy</h1>
        <p class="mt-3 text-sm md:text-base text-cui-mute">
          Effective {{ EFFECTIVE }} · Applies to the Itta website and the Itta Android app
        </p>
      </div>

      <!-- On large screens the contents rail sits beside the text. Below that it
           is dropped entirely rather than stacked — a table of contents above a
           13-section document is just an obstacle on a phone. -->
      <div class="lg:grid lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-12">
        <nav aria-label="Contents" class="hidden lg:block py-10">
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
             it the text runs the full width of the viewport and becomes hard to
             track line to line. -->
        <main class="py-10 md:py-12 max-w-[68ch] policy">
          <section id="summary">
            <h2>The short version</h2>
            <p>
              Itta connects clients with tailors, sellers and riders. To do that we hold your
              account details, the addresses an order travels between, and — if you choose to save
              them — your body measurements.
            </p>
            <ul>
              <li>
                <strong>We do not sell your personal data</strong>, and we do not run advertising or
                third-party analytics trackers in the app.
              </li>
              <li>
                <strong>Your measurements are not public.</strong> They are released to a tailor
                only for a commission they are actually working on, and that access ends by itself
                when the order closes.
              </li>
              <li>
                <strong>The body-scan photo never leaves your device.</strong> It is analysed
                locally and is not uploaded to us.
              </li>
              <li>
                You can export your data or delete your account from the app, and deletion has a
                30-day window in which you can change your mind.
              </li>
            </ul>
            <p class="text-sm">
              This summary is for orientation only — the sections below are what actually applies.
            </p>
          </section>

          <section id="who">
            <h2>Who this notice is from</h2>
            <p>
              {{ ENTITY.legalName }} is the data controller for the personal data described here
              &mdash; that is, we decide why and how it is processed.
              <template v-if="ENTITY.address"
                >Our registered address is {{ ENTITY.address }}.</template
              >
            </p>
            <p>
              We operate in Nigeria, and we handle personal data in line with the Nigeria Data
              Protection Act 2023 and the regulations made under it.
              <template v-if="ENTITY.ndpcRegistration">
                Our data-controller registration with the Nigeria Data Protection Commission is
                {{ ENTITY.ndpcRegistration }}.
              </template>
            </p>
          </section>

          <section id="collect">
            <h2>What we collect</h2>

            <h3>Information you give us</h3>
            <ul>
              <li>
                <strong>Account details</strong> — your name, email address, phone number and
                password. Passwords are stored only as a cryptographic hash; we never hold the
                password itself.
              </li>
              <li>
                <strong>Body measurements</strong>, if you save a measurement profile. These are
                treated with particular care — see <a href="#measurements">Your measurements</a>.
              </li>
              <li>
                <strong>Addresses</strong> you save for delivery and collection, including any
                directions you add for a rider.
              </li>
              <li>
                <strong>Photos and files</strong> you upload — a profile picture, reference images
                on a request, listing photographs, and proof-of-condition or proof-of-delivery
                images on an order.
              </li>
              <li>
                <strong>What you write</strong> — order notes, messages, reviews, bids, dispute
                submissions and support tickets.
              </li>
              <li>
                <strong>Identity verification</strong>, if you sell, tailor or ride on Itta.
                Verification is carried out by our identity provider and may involve an identity
                document, a selfie, a bank verification number or business details, depending on the
                tier you need.
              </li>
            </ul>

            <h3>Information created as you use Itta</h3>
            <ul>
              <li>
                <strong>Transactions</strong> — orders, bids, rentals, payouts, refunds and the coin
                and rewards ledger.
              </li>
              <li>
                <strong>Delivery records</strong> — the pickup and dropoff details of a shipment,
                its status trail, and the rider assigned to it. Where a rider's device provides
                coordinates, they are used to run and evidence the delivery.
              </li>
              <li>
                <strong>Device and session data</strong> — we keep a record of each signed-in device
                so you can review your active sessions and sign any of them out.
              </li>
              <li>
                <strong>Technical logs</strong> — IP address, browser or app version and error
                traces, used to keep the service running and to investigate abuse.
              </li>
            </ul>

            <h3>Payment information</h3>
            <p>
              Card and bank payments are processed by <strong>Paystack</strong>. Your card details
              are entered into Paystack's own secure form and are
              <strong>never stored on Itta's servers</strong>. We retain the transaction record —
              amount, status, reference and the last identifying digits Paystack returns — so that
              orders, payouts and refunds can be reconciled. If you receive payouts, we store the
              bank account details you provide for that purpose.
            </p>
          </section>

          <section id="measurements">
            <h2>Your measurements</h2>
            <p>
              Measurements are the most personal thing Itta holds, and the product promise is
              specific: <strong>only a tailor you have actually booked can see them.</strong> This
              is how that is enforced.
            </p>
            <ul>
              <li>
                <strong>Nobody sees your measurements by default.</strong> They are not shown on
                your public profile and are not visible to tailors browsing the platform.
              </li>
              <li>
                <strong>Before you accept a tailor</strong>, a tailor considering your request is
                shown only <em>coverage</em> — how much of a profile exists, region by region. No
                values are released at that stage.
              </li>
              <li>
                <strong>On acceptance</strong>, the tailor working on that specific order can read
                the measurements attached to it, so they can cut to your body. Where the profile was
                captured with the request, they see the version you agreed to at that moment rather
                than anything you changed later.
              </li>
              <li>
                <strong>Access ends by itself.</strong> When the order is completed or cancelled,
                the tailor's access stops. It is tied to the live commission rather than granted
                permanently, so there is nothing left behind to revoke.
              </li>
              <li>
                <strong>You can see who holds them.</strong> Itta can show you which tailors
                currently have access and what will end it.
              </li>
              <li>
                A tailor can never browse or enumerate your profiles — only read the one attached to
                work they hold.
              </li>
            </ul>
            <p>
              Deleting your account deletes your measurement profiles outright. They are not
              retained in an anonymised form.
            </p>
          </section>

          <section id="photos">
            <h2>Photos and the body scan</h2>
            <p>
              Itta can estimate measurements from a full-body photograph. That estimate runs
              <strong>entirely on your own device</strong>: the photograph is held in memory,
              analysed locally, and
              <strong>is never uploaded to Itta or stored on our servers</strong>. Only the
              resulting numbers are saved, and only if you choose to save them.
            </p>
            <p>
              For transparency: the first time you use the scan, your device downloads the analysis
              model from Google's hosting for it. That request reveals your IP address to Google in
              the ordinary way any file download does —
              <strong>your photograph is not part of it</strong>, and the model is cached
              afterwards.
            </p>
            <p>
              Estimated values are marked as estimates, both for you and for the tailor who later
              reads them, so nobody cuts cloth against a guess believing it was measured.
            </p>
            <p>
              Photos you deliberately upload — profile pictures, reference images, listing and proof
              photographs — are stored by us and are visible according to where you posted them.
            </p>
          </section>

          <section id="use">
            <h2>How we use it</h2>
            <p>We use personal data to:</p>
            <ul>
              <li>create and secure your account, and keep you signed in on your devices;</li>
              <li>
                run the marketplace — publishing listings, carrying requests and bids between you
                and a tailor or seller, and maintaining order and rental records;
              </li>
              <li>
                take payments, pay out to tailors, sellers and riders, and handle refunds and
                chargebacks;
              </li>
              <li>arrange collection and delivery, and give a rider what they need to find you;</li>
              <li>verify identity where the law or the role requires it, and prevent fraud;</li>
              <li>
                send you service messages about your orders, and notifications you have opted into;
              </li>
              <li>resolve disputes, respond to support requests, and enforce our terms;</li>
              <li>understand how features are used, in aggregate, to improve them.</li>
            </ul>
            <p>
              Depending on the activity, our lawful basis is performance of the contract between us,
              your consent (which you can withdraw), our legitimate interest in operating and
              protecting the service, or compliance with a legal obligation.
            </p>
          </section>

          <section id="sharing">
            <h2>Who we share it with</h2>
            <p>
              <strong
                >We do not sell personal data, and we do not share it with advertisers.</strong
              >
              We share only what a job requires, with:
            </p>
            <ul>
              <li>
                <strong>The other side of your transaction</strong> — a tailor, seller or client
                sees what they need to fulfil the order: your name, the delivery address, your
                brief, and (for a booked tailor only) the measurements described above.
              </li>
              <li>
                <strong>Riders</strong> — the pickup and dropoff name, address, directions and
                contact number for the leg they are carrying.
              </li>
              <li><strong>Paystack</strong>, to process payments and payouts.</li>
              <li>
                <strong>Our identity-verification provider</strong>, to confirm identity documents
                where verification is required.
              </li>
              <li>
                <strong>Infrastructure providers</strong> who host the service and deliver email on
                our behalf, under contract and only to provide those services.
              </li>
              <li>
                <strong>Authorities or advisers</strong>, where we are legally required to disclose,
                or where it is necessary to establish or defend a legal claim.
              </li>
            </ul>
            <p>
              Some of these providers operate outside Nigeria. Where personal data is transferred
              abroad, we rely on the transfer conditions permitted by the Nigeria Data Protection
              Act.
            </p>
          </section>

          <section id="rights">
            <h2>Your rights</h2>
            <p>You can, at any time:</p>
            <ul>
              <li>
                <strong>Get a copy of your data.</strong> Request an export from your account
                settings and we assemble your profile, preferences, addresses, measurements, orders
                and referrals into a downloadable file. The download stays available for
                <strong>7 days</strong>, then the file is destroyed.
              </li>
              <li>
                <strong>Correct what is wrong.</strong> Most details are editable directly in the
                app; anything that is not, we will correct on request.
              </li>
              <li>
                <strong>Delete your account.</strong> Deletion is scheduled with a
                <strong>30-day grace period</strong>, and you can cancel it within that window. On
                completion we delete your addresses, measurements, preferences, notifications,
                activity, entitlements and access tokens, and strip the identifying details from
                your account record.
                <br />
                Orders, referrals and reviews are kept in a form that no longer identifies you,
                because they are also the other party's business and financial record and we cannot
                erase their history of a transaction they were part of.
              </li>
              <li>
                <strong>Control what is visible.</strong> Your profile visibility, whether
                measurements are offered on a request, and who may message you are all settings you
                control.
              </li>
              <li>
                <strong>Withdraw consent</strong> where we relied on it, and
                <strong>object</strong> where we relied on legitimate interests.
              </li>
              <li>
                <strong>Turn off notifications</strong> you have opted into, per channel and topic.
              </li>
            </ul>
            <p>
              To exercise anything that is not already a control in the app, email
              <a :href="`mailto:${contactLine}`">{{ contactLine }}</a
              >. We respond within one month. If you are unsatisfied, you may complain to the
              Nigeria Data Protection Commission.
            </p>
          </section>

          <section id="retention">
            <h2>How long we keep it</h2>
            <ul>
              <li>
                <strong>While your account is open</strong> — we keep your account data so the
                service works.
              </li>
              <li>
                <strong>Account deletion</strong> — 30 days' grace, then the purge described above.
              </li>
              <li>
                <strong>Data exports</strong> — the generated file is kept for 7 days and then
                destroyed.
              </li>
              <li>
                <strong>Transaction and payout records</strong> — retained after deletion, without
                identifying details, for as long as tax, accounting and dispute-resolution
                obligations require.
              </li>
              <li>
                <strong>Body-scan photographs</strong> — never retained, because they never reach
                us.
              </li>
            </ul>
          </section>

          <section id="security">
            <h2>How we protect it</h2>
            <p>
              Traffic between your device and Itta is encrypted in transit. Passwords are stored
              only as hashes. Two-factor authentication is available, and you can see every
              signed-in device and revoke any of them. Access to measurements is gated by the live
              order relationship rather than by role, so holding a tailor account is not by itself
              enough to read anybody's body data.
            </p>
            <p>
              No service can promise perfect security. If a breach occurs that is likely to affect
              your rights, we will notify you and the Commission as the law requires.
            </p>
          </section>

          <section id="children">
            <h2>Children</h2>
            <p>
              Itta is not intended for children. You must be 18 or older to hold an account. If we
              learn that we hold a child's personal data without appropriate consent, we delete it.
            </p>
          </section>

          <section id="changes">
            <h2>Changes to this notice</h2>
            <p>
              We update this notice when our practices change. The effective date at the top always
              reflects the current version, and we will tell you in the app before a material change
              takes effect.
            </p>
          </section>

          <section id="contact">
            <h2>Contact us</h2>
            <p>
              For any privacy question or request, email
              <a :href="`mailto:${ENTITY.privacyEmail}`">{{ ENTITY.privacyEmail }}</a
              ><template v-if="ENTITY.dpoEmail">
                , or our Data Protection Officer at
                <a :href="`mailto:${ENTITY.dpoEmail}`">{{ ENTITY.dpoEmail }}</a></template
              >.
            </p>
            <p v-if="ENTITY.address">{{ ENTITY.legalName }}, {{ ENTITY.address }}.</p>
          </section>
        </main>
      </div>
    </div>

    <footer class="border-t border-cui-line mt-8">
      <div
        class="mx-auto max-w-6xl px-5 md:px-8 py-6 flex flex-wrap items-center justify-between gap-3"
      >
        <span class="text-[12px] text-cui-mute">
          &copy; {{ new Date().getFullYear() }} {{ ENTITY.legalName }}
        </span>
        <RouterLink to="/" class="text-[12px] font-semibold text-cui-accent hover:underline">
          Back to Itta
        </RouterLink>
      </div>
    </footer>
  </div>
</template>

<style scoped>
/* Scoped to `.policy` so the document gets real prose rhythm without pulling in
   a typography plugin or repeating utility classes on ~150 elements. */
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
  color: var(--cui-ink, #0f172a);
  letter-spacing: -0.01em;
  margin-bottom: 0.75rem;
}

.policy :deep(h3) {
  font-size: 0.9375rem;
  line-height: 1.375rem;
  font-weight: 700;
  color: var(--cui-ink, #0f172a);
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
.policy :deep(p + ul) {
  margin-top: 0.875rem;
}

.policy :deep(ul) {
  margin-top: 0.75rem;
  padding-left: 1.125rem;
  list-style: disc;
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

@media (min-width: 768px) {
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

/* A privacy notice gets printed and filed. Drop the navigation furniture and
   let the text use the page. */
@media print {
  .policy {
    max-width: none;
  }
}
</style>
