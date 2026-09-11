<script setup lang="ts">
/**
 * Public terms of service.
 *
 * Reachable without an account at `/terms`, for the same reasons as `/privacy`:
 * the register screen links here before an account exists, and an app-store
 * reviewer opens it on a desktop.
 *
 * The commercial mechanics described below are the ones the platform actually
 * implements — the dispute outcomes, the delivery fee split, the deposit and
 * damage rules that the rental terms already state, the fact that coins are
 * earned rather than bought. Where a number is configurable server-side (fees,
 * delivery rates, subscription prices) this document points at what is shown at
 * the point of purchase instead of hard-coding a figure that would go stale.
 *
 * What is NOT derivable from the code — the contracting entity, its address,
 * the commission rate as a matter of business policy — is either in
 * `LEGAL_ENTITY` or deliberately phrased as "as shown before you confirm".
 */
import LegalLayout from '@/components/legal/LegalLayout.vue';
import { LEGAL_ENTITY, type LegalSection } from '@/data/legal-entity';

const EFFECTIVE = '11 September 2026';

const sections: LegalSection[] = [
  { id: 'summary', title: 'The short version' },
  { id: 'agreement', title: 'This agreement' },
  { id: 'accounts', title: 'Accounts and eligibility' },
  { id: 'role', title: "Itta's role" },
  { id: 'commissions', title: 'Commissions and orders' },
  { id: 'marketplace', title: 'Marketplace purchases' },
  { id: 'rentals', title: 'Rentals' },
  { id: 'delivery', title: 'Delivery' },
  { id: 'payments', title: 'Payments, fees and payouts' },
  { id: 'cancellation', title: 'Cancellations and refunds' },
  { id: 'disputes', title: 'Disputes' },
  { id: 'content', title: 'Your content and conduct' },
  { id: 'measurements', title: 'Measurements' },
  { id: 'coins', title: 'Coins and rewards' },
  { id: 'subscriptions', title: 'Subscriptions' },
  { id: 'ip', title: 'Intellectual property' },
  { id: 'suspension', title: 'Suspension and closure' },
  { id: 'liability', title: 'Disclaimers and liability' },
  { id: 'changes', title: 'Changes to these terms' },
  { id: 'law', title: 'Governing law and contact' },
];
</script>

<template>
  <LegalLayout
    title="Terms of Service"
    :effective="EFFECTIVE"
    scope="Applies to the Itta website and the Itta Android app"
    :sections="sections"
  >
    <section id="summary">
      <h2>The short version</h2>
      <p>
        Itta is a marketplace. We connect clients with tailors, sellers and riders, hold the payment
        while work happens, and step in when something goes wrong. We are not the tailor and we are
        not the shop.
      </p>
      <ul>
        <li>
          <strong>Your contract for the work itself is with the other person</strong> — the tailor
          who sews your piece, the seller who ships your order, the vendor who rents you a dress.
        </li>
        <li>
          <strong>We take a fee</strong>, shown to you before you confirm anything. You never pay a
          charge you were not shown.
        </li>
        <li>
          <strong>If a job goes wrong, open a dispute.</strong> An Itta reviewer reads both sides
          and can order a refund.
        </li>
        <li>
          <strong>Be honest and be decent.</strong> Fake listings, abuse, and trying to take
          business off-platform to dodge the protections can cost you your account.
        </li>
      </ul>
      <p class="text-sm">
        This summary is for orientation only — the sections below are what actually applies.
      </p>
    </section>

    <section id="agreement">
      <h2>This agreement</h2>
      <p>
        These terms are a contract between you and {{ LEGAL_ENTITY.legalName }} ("Itta", "we",
        "us"). They apply whenever you use the Itta website or the Itta app, whether or not you have
        an account.
      </p>
      <p>
        By creating an account, placing an order, bidding, listing an item or otherwise using Itta,
        you accept these terms. If you do not accept them, do not use the service.
      </p>
      <p>
        Some activities have their own additional terms, which apply on top of these: rentals have a
        versioned rental agreement you accept per booking, and a paid plan has the terms shown when
        you subscribe. Where those conflict with this document on their specific subject, the more
        specific terms win.
      </p>
      <p>
        Our <RouterLink to="/privacy">Privacy Policy</RouterLink> explains what we do with personal
        data and forms part of this agreement.
      </p>
    </section>

    <section id="accounts">
      <h2>Accounts and eligibility</h2>
      <ul>
        <li>
          <strong>You must be at least 18</strong> to hold an Itta account and to enter into these
          terms.
        </li>
        <li>
          <strong>Give accurate details and keep them current.</strong> Your name, contact details
          and, where relevant, your business and bank details must be true and yours.
        </li>
        <li>
          <strong>Your account is yours to protect.</strong> Keep your password private, and tell us
          promptly if you think someone else has access. Two-factor authentication is available, and
          you can see and revoke every signed-in device.
        </li>
        <li>
          <strong>Verification.</strong> If you tailor, sell or ride on Itta, we require identity
          verification before you can be paid, and we may require more of it as your volumes grow.
          We can withhold payouts and restrict features until verification is complete.
        </li>
        <li>
          <strong>One person, one identity.</strong> You may hold more than one profile — a client
          profile and a tailor profile, for instance — but you may not impersonate anyone, and you
          may not open a new account to evade a suspension.
        </li>
      </ul>
    </section>

    <section id="role">
      <h2>Itta's role</h2>
      <p>
        <strong>Itta is an intermediary.</strong> We provide the platform on which clients, tailors,
        sellers, vendors and riders find each other and transact. When you commission a garment, buy
        a product or rent an item, the contract to do that work or supply that item is
        <strong>between you and the other user</strong>. Itta is not a party to it.
      </p>
      <p>That means, in practice:</p>
      <ul>
        <li>
          the tailor is responsible for the workmanship, the fit and the timeline they promised;
        </li>
        <li>the seller is responsible for the item being as described and fit to sell;</li>
        <li>the vendor is responsible for the rental item being clean, complete and available;</li>
        <li>you are responsible for the accuracy of what you ask for and for paying for it.</li>
      </ul>
      <p>
        We do not inspect items before they ship, and verification of a user is not a guarantee of
        their work. What we do provide is the payment flow, the record of what was agreed, and a
        dispute process with real outcomes.
      </p>
    </section>

    <section id="commissions">
      <h2>Commissions and orders</h2>
      <p>A bespoke commission reaches a tailor one of two ways:</p>
      <ul>
        <li>
          <strong>A public sew post</strong> that tailors bid on. You choose a bid; accepting it
          creates the order.
        </li>
        <li>
          <strong>A direct request</strong> to one tailor, which they accept or decline. Accepting
          creates the order.
        </li>
      </ul>
      <p>
        <strong>An accepted bid is a commitment on both sides.</strong> The price, the delivery
        promise and the brief are fixed at that moment, and the measurements attached to the request
        are the ones the work is cut to.
      </p>
      <p>
        The order then moves through recorded milestones. The tailor advances them in order; some
        stages require photographic evidence. If a tailor needs more time they can request an
        extension, which only takes effect if you approve it. When the piece reaches you, you
        confirm receipt — that is what completes the order and releases the tailor's payment.
      </p>
      <div class="note">
        <p>
          <strong>Do not take the transaction off Itta.</strong> Arranging payment outside the
          platform removes every protection in these terms — the held payment, the milestone record
          and the dispute process — and is grounds for suspension.
        </p>
      </div>
    </section>

    <section id="marketplace">
      <h2>Marketplace purchases</h2>
      <p>
        Sellers list ready-made items. A listing must accurately describe what is being sold,
        including its condition, size and any flaws, and the photographs must be of the actual item.
        Prices are set by the seller and shown inclusive of any buyer fee before you confirm.
      </p>
      <p>
        Ownership and risk pass to you on delivery. If what arrives is not what was described, raise
        it through the order rather than privately — the dispute process can only act on what it can
        see.
      </p>
    </section>

    <section id="rentals">
      <h2>Rentals</h2>
      <p>
        A rental is a contract between you and the vendor who owns the item.
        <strong
          >Each booking has its own rental terms, which you accept at the point of booking</strong
        >
        and which are recorded against that booking with their version, so both sides can see
        exactly what was agreed.
      </p>
      <p>Those terms govern the specifics, including:</p>
      <ul>
        <li>the rental period, and what counts as a late return;</li>
        <li>
          the <strong>refundable deposit</strong> — held rather than spent, and returned after the
          vendor confirms the item came back undamaged, complete and on time;
        </li>
        <li>
          the <strong>damage policy</strong> — a vendor opens a claim with photographs and a written
          reason, and a claim within the deposit is deducted from the refund;
        </li>
        <li>care obligations, such as not altering or independently cleaning the item;</li>
        <li>cancellation, and what is refundable when.</li>
      </ul>
      <p>
        If you and the vendor disagree about a damage claim, either side can escalate it to Itta
        within the window the rental terms set.
      </p>
    </section>

    <section id="delivery">
      <h2>Delivery</h2>
      <p>
        Local collection and delivery can be carried out by Itta's rider network. The delivery price
        is quoted by us and confirmed before you commit; what you pay covers both the rider's fee
        and our margin on the run.
      </p>
      <ul>
        <li>
          <strong>Give an address someone can actually find.</strong> A rider works from the address
          and directions recorded at the time of the order. Failed deliveries caused by wrong or
          unreachable details may be rechargeable.
        </li>
        <li>
          <strong>Some legs require proof.</strong> Rental collections and returns are evidenced
          with photographs and a handover code; that evidence is what a later damage claim is read
          against.
        </li>
        <li>
          Riders are independent of the client, tailor and seller, and are responsible for the item
          while it is in their care on a leg.
        </li>
        <li>
          Where a parcel is sent by a courier rather than an Itta rider, that carrier's terms apply
          to the carriage.
        </li>
      </ul>
    </section>

    <section id="payments">
      <h2>Payments, fees and payouts</h2>
      <p>
        Payments are processed by <strong>Paystack</strong>. Card details are entered into
        Paystack's own secure form and never reach Itta's servers.
      </p>
      <ul>
        <li>
          <strong>Fees are shown before you confirm.</strong> Itta charges a fee on transactions,
          and delivery is quoted separately. Both appear on the order before you pay. We may change
          our fees, but never retroactively for an order you have already placed.
        </li>
        <li>
          <strong>Payment is held until the work is done.</strong> Funds for a commission are
          released to the tailor on completion, not on acceptance, which is what makes the dispute
          process meaningful.
        </li>
        <li>
          <strong>Payouts</strong> go to the verified bank account on your profile. You are
          responsible for the accuracy of those details; we are not liable for money sent to an
          account you entered incorrectly.
        </li>
        <li>
          <strong>Taxes are yours.</strong> If you earn on Itta, you are responsible for your own
          tax obligations on that income.
        </li>
        <li><strong>All amounts are in Nigerian Naira</strong> unless stated otherwise.</li>
      </ul>
    </section>

    <section id="cancellation">
      <h2>Cancellations and refunds</h2>
      <p>
        <strong>Before work starts</strong>, either party to a commission can cancel an active
        order, and the client is refunded. Once a tailor has bought cloth or begun cutting, a
        cancellation is a matter for agreement between you, or for a dispute if you cannot agree.
      </p>
      <p><strong>Rental cancellations</strong> follow the rental terms accepted at booking.</p>
      <p>
        <strong>Refunds</strong> are returned to the original payment method. Where a refund is
        ordered as the outcome of a dispute, we refund the amount the reviewer determines, which may
        be part of the order value rather than all of it.
      </p>
      <p>
        Fees already incurred on a completed service — a delivery run that was actually made, for
        instance — are not automatically refundable.
      </p>
    </section>

    <section id="disputes">
      <h2>Disputes</h2>
      <p>
        If an order goes wrong, raise a dispute on that order. Both sides can post messages and
        evidence to the thread, and an Itta reviewer reads it.
      </p>
      <p>A dispute moves through review and ends in one of two outcomes:</p>
      <ul>
        <li><strong>A refund</strong>, in full or in part, ordered by the reviewer; or</li>
        <li><strong>No action</strong>, where the order stands as completed.</li>
      </ul>
      <p>
        We may ask either side for more information before deciding, and we may decide against the
        party that does not provide it. Our decision on the release of funds held on the platform is
        final as between us and you; it does not take away any legal right you have against the
        other party.
      </p>
      <p>
        Please raise a dispute before a chargeback. A chargeback opened while a dispute is in
        progress may lead to your account being restricted while it is resolved.
      </p>
    </section>

    <section id="content">
      <h2>Your content and conduct</h2>
      <p>
        You keep ownership of what you post — your photographs, listings, portfolio, briefs and
        reviews. You give us a non-exclusive, royalty-free licence to host, display and reproduce
        that content for the purpose of operating and promoting the service. That licence ends when
        you delete the content, except where it has to remain as part of a transaction record or
        where someone else has already shared it.
      </p>
      <p>You are responsible for what you post. Do not:</p>
      <ul>
        <li>
          list an item you do not have, cannot supply, or which infringes someone else's design or
          trade mark;
        </li>
        <li>use photographs that are not yours, or that misrepresent the item;</li>
        <li>post false reviews, or pressure anyone into changing a truthful one;</li>
        <li>harass, threaten or abuse anyone, or post hateful or sexual content;</li>
        <li>solicit payment outside Itta, or use the platform to launder money or defraud;</li>
        <li>scrape, reverse-engineer or attack the service, or interfere with its security.</li>
      </ul>
      <p>
        You can report content or block another user. We review reports and may remove content or
        restrict an account. We are not obliged to monitor everything posted, but we will act on
        what is reported to us.
      </p>
    </section>

    <section id="measurements">
      <h2>Measurements</h2>
      <p>
        If you save measurements, they are released only to a tailor you have actually booked, for
        the commission they are working on, and that access ends when the order closes. The
        <RouterLink to="/privacy">Privacy Policy</RouterLink> sets this out in full.
      </p>
      <p>
        <strong>If you are a tailor</strong>, measurements you receive are given to you for one
        purpose: making the piece you were commissioned to make. You may not keep them after the
        order, share them, or use them for anything else. Doing so is a breach of these terms and of
        data-protection law.
      </p>
      <p>
        Photo-estimated values are marked as estimates. They are an aid, not a guarantee, and a
        tailor should confirm them before cutting.
      </p>
    </section>

    <section id="coins">
      <h2>Coins and rewards</h2>
      <ul>
        <li>
          <strong>Coins are earned on Itta, not bought.</strong> They are a loyalty feature, and can
          be spent on things like listing boosts and profile cosmetics.
        </li>
        <li>
          <strong>Coins have no cash value.</strong> They are not money, not a payment instrument
          and not property. They cannot be exchanged for cash, transferred or sold.
        </li>
        <li>
          We can adjust, expire or withdraw coins — including correcting a balance obtained through
          a bug, or abuse of the rewards system — and we can change what the store offers.
        </li>
        <li>Unspent coins are lost when an account is closed.</li>
      </ul>
    </section>

    <section id="subscriptions">
      <h2>Subscriptions</h2>
      <p>
        Some features are offered on a paid plan. Where they are, the price, the billing interval
        and what is included are shown before you subscribe.
      </p>
      <ul>
        <li>Subscriptions renew automatically at the interval shown until you cancel.</li>
        <li>
          You can cancel at any time; cancellation stops the next renewal and you keep the benefits
          until the end of the period you have paid for.
        </li>
        <li>
          Part-periods are not refunded unless the law requires it or we have failed to provide what
          the plan promised.
        </li>
        <li>
          If we change a plan's price we will tell you before the change applies to you, and you can
          cancel instead.
        </li>
      </ul>
    </section>

    <section id="ip">
      <h2>Intellectual property</h2>
      <p>
        The Itta name, logo, interface, and the software behind the service belong to us. These
        terms do not give you any right to use our brand, copy the interface, or build a competing
        service from it.
      </p>
      <p>
        If you believe something on Itta infringes your intellectual property, contact us at
        <a :href="`mailto:${LEGAL_ENTITY.legalEmail}`">{{ LEGAL_ENTITY.legalEmail }}</a>
        with enough detail to identify the work and the listing, and we will investigate.
      </p>
    </section>

    <section id="suspension">
      <h2>Suspension and closure</h2>
      <p>
        We can suspend or restrict an account where we reasonably believe these terms have been
        broken, where there is fraud or a risk to other users, or where the law requires it. Where
        it is fair to do so we will tell you why and give you a chance to respond; where the risk is
        serious we may act first.
      </p>
      <p>
        <strong>You can close your account at any time</strong> from the app. Deletion is scheduled
        with a 30-day grace period during which you can change your mind. Closing an account does
        not cancel obligations already owed — an order in progress, money due, or a dispute under
        way still has to be settled.
      </p>
    </section>

    <section id="liability">
      <h2>Disclaimers and liability</h2>
      <p>
        Itta is provided as it is. We work to keep the service available and accurate, but we do not
        promise it will be uninterrupted or error-free, and we do not warrant the quality, safety or
        legality of anything a user lists, makes or supplies.
      </p>
      <p>
        <strong>We are not liable for the acts of other users.</strong> A tailor's workmanship, a
        seller's item and a vendor's rental are their responsibility, not ours.
      </p>
      <p>
        To the extent the law allows, we are not liable for indirect or consequential loss, for lost
        profit, or for loss caused by your own breach of these terms. Where we are liable, our total
        liability to you for any claim connected to an order is limited to the amount you paid
        through Itta on that order.
      </p>
      <p>
        Nothing here excludes liability that cannot lawfully be excluded, including for death or
        personal injury caused by negligence, or for fraud.
      </p>
    </section>

    <section id="changes">
      <h2>Changes to these terms</h2>
      <p>
        We update these terms as the service changes. The effective date at the top always reflects
        the current version. Where a change materially affects your rights we will tell you in the
        app before it takes effect. Continuing to use Itta after that point means you accept the
        updated terms; if you do not, you can close your account.
      </p>
      <p>Changes never apply retroactively to an order you have already placed.</p>
    </section>

    <section id="law">
      <h2>Governing law and contact</h2>
      <p>
        These terms are governed by the laws of {{ LEGAL_ENTITY.governingLaw }}, and the courts of
        {{ LEGAL_ENTITY.governingLaw }} have jurisdiction over any dispute arising from them. If you
        are a consumer, this does not deprive you of the protection of any mandatory law that would
        otherwise apply to you.
      </p>
      <p>If any part of these terms is found unenforceable, the rest continues to apply.</p>
      <p>
        Questions about these terms:
        <a :href="`mailto:${LEGAL_ENTITY.legalEmail}`">{{ LEGAL_ENTITY.legalEmail }}</a
        >. Questions about personal data:
        <a :href="`mailto:${LEGAL_ENTITY.privacyEmail}`">{{ LEGAL_ENTITY.privacyEmail }}</a
        >.
      </p>
      <p v-if="LEGAL_ENTITY.address">{{ LEGAL_ENTITY.legalName }}, {{ LEGAL_ENTITY.address }}.</p>
    </section>
  </LegalLayout>
</template>
