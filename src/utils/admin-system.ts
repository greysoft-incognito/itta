// The admin "System" area: configuration and tooling sections that live behind
// one sidebar entry (AdminLayout) and are listed as cards on AdminSystemPage.
// Defined once here so the sidebar visibility check, the highlight rule and the
// page itself never drift apart.

export interface AdminSection {
  label: string;
  description: string;
  icon: string;
  to: string;
  permission: string;
}

export const ADMIN_SYSTEM_PATH = '/admin/system';

export const ADMIN_SYSTEM_SECTIONS: AdminSection[] = [
  {
    label: 'Carousel',
    description: 'Home hero slides',
    icon: 'ri-slideshow-3-line',
    to: '/admin/carousel',
    permission: 'marketplace.manage',
  },
  {
    label: 'Style Day',
    description: 'Timed style discounts',
    icon: 'ri-flashlight-line',
    to: '/admin/style-events',
    permission: 'marketplace.manage',
  },
  {
    label: 'Plans',
    description: 'Subscriptions & pricing',
    icon: 'ri-price-tag-3-line',
    to: '/admin/plans',
    permission: 'plans.manage',
  },
  {
    label: 'Coin ledger',
    description: 'Manual adjustments',
    icon: 'ri-coin-line',
    to: '/admin/ledger',
    permission: 'gamification.adjust',
  },
  {
    label: 'Partners',
    description: 'Measurement API shops',
    icon: 'ri-ruler-line',
    to: '/admin/partners',
    permission: 'partners.manage',
  },
  {
    label: 'Maintenance',
    description: 'Scheduled sweeps',
    icon: 'ri-tools-line',
    to: '/admin/maintenance',
    permission: 'maintenance.run',
  },
  {
    label: 'Access',
    description: 'Roles & permissions',
    icon: 'ri-key-2-line',
    to: '/admin/access',
    permission: 'admin.manage',
  },
  {
    label: 'Audit',
    description: 'Action history',
    icon: 'ri-file-list-3-line',
    to: '/admin/audit',
    permission: 'audit.view',
  },
];

/** The System sections an operator may open (by their permissions). */
export function visibleSystemSections(can: (permission: string) => boolean): AdminSection[] {
  return ADMIN_SYSTEM_SECTIONS.filter((section) => can(section.permission));
}

/** True on the System page or inside any of its sections (incl. detail pages). */
export function isSystemPath(path: string): boolean {
  if (path === ADMIN_SYSTEM_PATH || path.startsWith(`${ADMIN_SYSTEM_PATH}/`)) {
    return true;
  }

  return ADMIN_SYSTEM_SECTIONS.some(
    (section) => path === section.to || path.startsWith(`${section.to}/`),
  );
}
