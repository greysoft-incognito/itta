/* Single source of truth for event details + form option sets. The landing
   copy, the registration <select>s, and the admin filters all read from here
   so they never drift apart. Edit these to re-skin the site for a new event. */

export const EVENT = {
  name: 'Tailor/Designers  Conference',
  // Shown stacked in the hero (each string on its own line).
  taglineLines: [
    'Premium Clients from Diaspora and Major Nigerian Cities: UK, USA, Canada, Lagos, Abuja...',
    'Access to Luxury Fashion',
    'Catalog for Fashion Enthusiast',
  ],
  // Single-line version for meta / share text.
  tagline:
    'Premium clients from the diaspora and major Nigerian cities, access to luxury fashion, a catalog for fashion enthusiasts.',
  dateLabel: 'Friday, 10 July 2026',
  dateISO: '2026-07-10',
  timeLabel: '10:00 AM – 4:00 PM',
  venue: 'GreyHobb, 31 Gwari Avenue',
  city: 'Barnawa, Kaduna',
  inquiryPhone: '07017748284',
};

// How the attendee will join. Value stored in Firestore, label shown in UI.
export const ATTENDANCE_MODES = [
  { value: 'in-person', label: 'In person' },
  { value: 'virtual', label: 'Virtual (join online)' },
];

// Attendee types, value stored in Firestore, label shown in UI.
export const ATTENDEE_TYPES = [
  { value: 'tailor', label: 'Tailor / Designer' },
  { value: 'enthusiast', label: 'Fashion Design Enthusiast' },
  { value: 'fabric-dealer', label: 'Fabric Dealer' },
  { value: 'industry', label: 'Industry & Media' },
];

// Session batches, capped seating across three windows.
export const SESSION_BATCHES = [
  { value: '10-12', label: '10:00 AM – 12:00 PM' },
  { value: '12-2', label: '12:00 PM – 2:00 PM' },
  { value: '2-4', label: '2:00 PM – 4:00 PM' },
];

// Optional "how did you hear about us" sources.
export const HEARD_SOURCES = [
  { value: 'instagram', label: 'Instagram' },
  { value: 'twitter', label: 'X / Twitter' },
  { value: 'friend', label: 'A friend or colleague' },
  { value: 'itta-app', label: 'The itta app' },
  { value: 'email', label: 'Email / newsletter' },
  { value: 'other', label: 'Somewhere else' },
];

/** Look up a human label from a stored value for any option set. */
export function labelFor(options, value) {
  return options.find((o) => o.value === value)?.label ?? value ?? '-';
}
