// Versioned rental terms. The renter agrees to the current version
// before a booking is confirmed; the version is stamped onto the
// Rental so the contract is auditable even after the doc is updated.
//
// Backend equivalent: GET /rentals/terms/current returning this exact
// shape. See BACKEND_TODO §8.n. While the endpoint is missing the
// booking flow imports this fixture directly.

import type { RentalTerms } from '@/types/domain';

/**
 * Use a `{{deposit}}` placeholder so the booking flow can substitute
 * the actual ₦ amount at render time without hard-coding it here.
 */
export const currentRentalTerms: RentalTerms = {
  version: '2026-06-26',
  publishedAt: '2026-06-26T00:00:00.000Z',
  content: `Itta rentals are a contract between you (the renter) and the
vendor who owns the item. By accepting these terms you commit to the
following:

1. RENTAL PERIOD
You pick the start and end dates at booking. Pick-up happens on the
start date (the vendor confirms the time); the item must be back in
the vendor's hands by the end of the end date. The rental is for the
window you booked — not "as long as you need it".

2. DEPOSIT
A refundable deposit of {{deposit}} is charged with the rental fee.
The deposit is held — not spent — and is refunded in full within 48
hours of the vendor confirming the item came back undamaged, complete,
and on time. The rental fee itself is non-refundable.

3. DAMAGE POLICY
Visible damage (stains, tears, missing components, alterations) is
charged against your deposit. The vendor opens a damage claim with
photographs and a written reason within 48 hours of return. If the
claim is for an amount within the deposit, the matching portion is
deducted from your refund and the remainder is returned to you. If
the claim is for more than the deposit, the excess is recovered
through Itta's dispute process — you are not automatically charged
beyond the deposit you paid up-front.

4. LATE RETURN
Every day past the end-date is charged at the item's daily rate and
deducted from the deposit first. Returns more than 3 days late
without prior arrangement transition the booking to dispute.

5. CARE
Do not alter the item (sewing, dye, perfume saturation). Do not have
the item professionally cleaned — the vendor handles cleaning between
rentals. Reasonable wear (one event, a few hours' use) is expected
and is not damage.

6. CANCELLATION
You may cancel up to 48 hours before the start date for a full
refund of the rental fee + deposit. Cancellations inside the 48-hour
window forfeit 50% of the rental fee; the deposit is still returned.

7. DISPUTES
If you and the vendor disagree on a damage claim, either party can
escalate to Itta within 7 days of the claim opening. Itta reviews the
photos, your messages, and the vendor's evidence, and resolves the
claim — usually within 3 business days. Itta's decision is final
within the platform.

8. ACCEPTANCE
By ticking the required boxes below and confirming the booking you
accept these terms in full for this rental. These terms apply only
to the booking you are confirming; renting again triggers a fresh
acceptance.`,
  required: [
    {
      id: 'damage-up-to-deposit',
      label: 'I understand my deposit covers damage up to {{deposit}}.',
    },
    {
      id: 'return-by-end-date',
      label: 'I will return the item by the end date or pay late fees.',
    },
    {
      id: 'agree-to-terms',
      label: 'I agree to the rental terms above.',
    },
  ],
};
