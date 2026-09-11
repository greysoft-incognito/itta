/**
 * ⚠ BUSINESS INPUT — confirm before either legal page is relied on.
 *
 * The Terms of Service and the Privacy Policy both have to identify the
 * contracting entity and give a working contact route. These are the only
 * values on those pages that engineering cannot derive from the code, so they
 * live here once rather than drifting apart in two files.
 *
 * Empty strings render as nothing rather than as a visible placeholder — a
 * legal page should omit a detail it does not have rather than publish "TODO"
 * to users.
 */
export const LEGAL_ENTITY = {
  /** Registered company name, e.g. "Itta Technologies Limited". */
  legalName: 'Itta',
  /** Registered address, shown in the contact sections when set. */
  address: '',
  /** Monitored mailbox for privacy and data-protection requests. */
  privacyEmail: 'privacy@itta.ng',
  /** Monitored mailbox for contractual and terms questions. */
  legalEmail: 'legal@itta.ng',
  /** Data Protection Officer, where one is appointed. */
  dpoEmail: '',
  /** NDPC data-controller registration number, once filed. */
  ndpcRegistration: '',
  /** Jurisdiction whose law governs the terms. */
  governingLaw: 'the Federal Republic of Nigeria',
};

/** A section heading rendered in the sticky contents rail. */
export interface LegalSection {
  id: string;
  title: string;
}
