// Mock auth, frontend is entirely self-contained (no backend wiring).
// A User (the auth identity) owns up to one Client and one Creator profile; the
// active role decides which profile is the runtime owner. The demo email is
// preloaded with both profiles so the account switcher demos cleanly.

import type {
  UserRole,
  Client,
  Creator,
  User,
  Account,
  AccountKyc,
  PersonIdentity,
} from '@/types/domain';
import { buildFashionId } from '@/utils/fashion-id';

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload extends LoginPayload {
  role: UserRole;
  name: string;
}

export interface AuthResponse {
  token: string;
  user: User;
  activeRole: UserRole;
}

const delay = (ms = 350) => new Promise((r) => setTimeout(r, ms));
const fakeToken = () =>
  `mock.${Date.now().toString(36)}.${Math.random().toString(36).slice(2, 10)}`;

// Demo presets: both addresses sign you into the same multi-profile User.
// The email used picks which profile is active on login.
export const DEMO_EMAILS = {
  client: 'client@itta.demo',
  creator: 'creator@itta.demo',
} as const;
export const DEMO_PASSWORD = 'demo';

const demoClientUser: Client = {
  id: 'client-me',
  fashionId: buildFashionId('U', 9001),
  role: 'client',
  name: 'Amina Okoye',
  email: DEMO_EMAILS.client,
  location: 'Lagos, Nigeria',
  createdAt: '2025-09-01T00:00:00Z',
  plusSubscriber: false,
  followerCount: 42,
};

// Matches mockCreators[0] so the Creator side feels like that creator's profile
const demoCreatorUser: Creator = {
  id: 'creator-001',
  fashionId: buildFashionId('U', 1001),
  role: 'creator',
  name: 'Aisha Kalu',
  email: DEMO_EMAILS.creator,
  location: 'Lekki, Lagos',
  createdAt: '2024-08-01T00:00:00Z',
  specialisms: ['Agbada', 'Kaftan', 'Aso-Oke'],
  bio: 'Bespoke agbada and aso-oke specialist. 8 years experience.',
  rating: 4.9,
  reviewCount: 124,
  completedJobs: 287,
  avgTurnaroundDays: 7,
  startingPrice: 15000,
  proSubscriber: true,
  online: true,
  followerCount: 318,
};

function freshKyc(): AccountKyc {
  return { tier: 0, status: 'unverified' };
}

function verifiedKyc(tier: 1 | 2): AccountKyc {
  return {
    tier,
    status: 'verified',
    submittedAt: '2025-09-15T00:00:00Z',
    verifiedAt: '2025-09-15T03:00:00Z',
  };
}

function makeAccount(user: Client | Creator, kyc: AccountKyc, identity: PersonIdentity = {}): Account {
  return {
    id: `acct-${user.id}`,
    role: user.role,
    user,
    kyc,
    identity,
    createdAt: user.createdAt,
  };
}

const demoIdentity: PersonIdentity = {
  legalName: 'Amina Okoye',
  dateOfBirth: '1995-04-12',
  nin: '12345678901',
  ninStatus: 'verified',
  phone: '+2348012345678',
  phoneVerifiedAt: '2025-09-14T10:00:00Z',
  addressLine1: '14 Admiralty Way',
  city: 'Lekki',
  state: 'Lagos',
};

const demoUser: User = {
  id: 'user-demo',
  email: DEMO_EMAILS.client,
  phone: demoIdentity.phone,
  phoneVerifiedAt: demoIdentity.phoneVerifiedAt,
  profiles: [
    makeAccount(demoClientUser, verifiedKyc(1), demoIdentity),
    makeAccount(demoCreatorUser, verifiedKyc(2), demoIdentity),
  ],
  activeRole: 'client',
};

function inferRole(email: string, fallback: UserRole): UserRole {
  const e = email.toLowerCase();
  if (e === DEMO_EMAILS.creator) return 'creator';
  if (e === DEMO_EMAILS.client) return 'client';
  if (e.includes('fashion') || e.includes('tailor') || e.includes('designer')) return 'creator';
  return fallback;
}

function profileFromInput(payload: LoginPayload | RegisterPayload, role: UserRole): Client | Creator {
  const id = `mock-${payload.email.toLowerCase().split('@')[0]}`;
  const name =
    'name' in payload && payload.name
      ? payload.name
      : payload.email.split('@')[0]?.replace(/[._-]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) ||
        'Itta User';

  const base = {
    id,
    fashionId: buildFashionId('U', Math.floor(Math.random() * 9000) + 1000),
    name,
    email: payload.email,
    location: 'Nigeria',
    createdAt: new Date().toISOString(),
  };

  if (role === 'creator') {
    return {
      ...base,
      role: 'creator',
      specialisms: ['Agbada'],
      bio: '',
      rating: 0,
      reviewCount: 0,
      completedJobs: 0,
      avgTurnaroundDays: 7,
      startingPrice: 10000,
      proSubscriber: false,
    };
  }
  return {
    ...base,
    role: 'client',
    plusSubscriber: false,
  };
}

function userFromInput(payload: LoginPayload | RegisterPayload, role: UserRole): User {
  const profile = profileFromInput(payload, role);
  return {
    id: `user-${profile.id}`,
    email: payload.email,
    profiles: [makeAccount(profile, freshKyc())],
    activeRole: role,
  };
}

function resolveDemoActiveRole(email: string): UserRole {
  return email.toLowerCase() === DEMO_EMAILS.creator ? 'creator' : 'client';
}

export const authApi = {
  async login(payload: LoginPayload, expectedRole: UserRole = 'client'): Promise<AuthResponse> {
    await delay();
    const e = payload.email.toLowerCase();
    if (e === DEMO_EMAILS.client || e === DEMO_EMAILS.creator) {
      return { token: fakeToken(), user: demoUser, activeRole: resolveDemoActiveRole(payload.email) };
    }
    const role = inferRole(payload.email, expectedRole);
    const user = userFromInput(payload, role);
    return { token: fakeToken(), user, activeRole: role };
  },

  async register(payload: RegisterPayload): Promise<AuthResponse> {
    await delay();
    const user = userFromInput(payload, payload.role);
    return { token: fakeToken(), user, activeRole: payload.role };
  },

  /**
   * Link the other-role profile to an existing User. The mock generates a stub
   * profile, reusing the user's existing identity; the caller can overwrite
   * fields via the returned Account.
   */
  async linkAccount(
    user: User,
    role: UserRole,
    draft: { name?: string; specialisms?: string[]; location?: string } = {},
  ): Promise<Account> {
    await delay(250);
    const existing = user.profiles[0];
    const identity = existing?.identity ?? {};
    const name = draft.name?.trim() || identity.legalName || existing?.user.name || 'Itta User';
    const base = {
      id: `${role}-${user.id}-${Date.now().toString(36)}`,
      fashionId: buildFashionId('U', Math.floor(Math.random() * 9000) + 1000),
      name,
      email: user.email,
      location: draft.location || identity.city || 'Nigeria',
      createdAt: new Date().toISOString(),
    };
    const profile: Client | Creator =
      role === 'creator'
        ? {
            ...base,
            role: 'creator',
            specialisms: draft.specialisms?.length ? draft.specialisms : ['Agbada'],
            bio: '',
            rating: 0,
            reviewCount: 0,
            completedJobs: 0,
            avgTurnaroundDays: 7,
            startingPrice: 10000,
            proSubscriber: false,
          }
        : { ...base, role: 'client', plusSubscriber: false };
    return makeAccount(profile, freshKyc(), { ...identity });
  },

  async me(): Promise<null> {
    await delay(100);
    return null;
  },

  async logout(): Promise<void> {
    await delay(80);
  },
};
