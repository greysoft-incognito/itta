// Mock auth, frontend is entirely self-contained (no backend wiring).
// A Person can own up to one Client account and one Creator account; the
// demo email is preloaded with both so the AccountSwitcher demos cleanly.

import type {
  UserRole,
  Client,
  Creator,
  Person,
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
  person: Person;
  activeAccountId: string;
}

const delay = (ms = 350) => new Promise((r) => setTimeout(r, ms));
const fakeToken = () =>
  `mock.${Date.now().toString(36)}.${Math.random().toString(36).slice(2, 10)}`;

// Demo presets: both addresses sign you into the same multi-account Person.
// The email used picks which account is active on login.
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

// Matches mockCreators[0] so the Creator side feels like that creator's account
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

function makeAccount(user: Client | Creator, kyc: AccountKyc): Account {
  return {
    id: `acct-${user.id}`,
    role: user.role,
    user,
    kyc,
    createdAt: user.createdAt,
  };
}

const demoClientAccount: Account = makeAccount(demoClientUser, verifiedKyc(1));
const demoCreatorAccount: Account = makeAccount(demoCreatorUser, verifiedKyc(2));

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

const demoPerson: Person = {
  id: 'person-demo',
  email: DEMO_EMAILS.client,
  identity: demoIdentity,
  accounts: [demoClientAccount, demoCreatorAccount],
  primaryAccountId: demoClientAccount.id,
};

function inferRole(email: string, fallback: UserRole): UserRole {
  const e = email.toLowerCase();
  if (e === DEMO_EMAILS.creator) return 'creator';
  if (e === DEMO_EMAILS.client) return 'client';
  if (e.includes('fashion') || e.includes('tailor') || e.includes('designer')) return 'creator';
  return fallback;
}

function userFromInput(payload: LoginPayload | RegisterPayload, role: UserRole): Client | Creator {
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

function personFromInput(payload: LoginPayload | RegisterPayload, role: UserRole): Person {
  const user = userFromInput(payload, role);
  const account = makeAccount(user, freshKyc());
  return {
    id: `person-${user.id}`,
    email: payload.email,
    identity: {},
    accounts: [account],
    primaryAccountId: account.id,
  };
}

function resolveDemoActiveAccount(email: string): string {
  return email.toLowerCase() === DEMO_EMAILS.creator
    ? demoCreatorAccount.id
    : demoClientAccount.id;
}

export const authApi = {
  async login(payload: LoginPayload, expectedRole: UserRole = 'client'): Promise<AuthResponse> {
    await delay();
    const e = payload.email.toLowerCase();
    if (e === DEMO_EMAILS.client || e === DEMO_EMAILS.creator) {
      return {
        token: fakeToken(),
        person: demoPerson,
        activeAccountId: resolveDemoActiveAccount(payload.email),
      };
    }
    const role = inferRole(payload.email, expectedRole);
    const person = personFromInput(payload, role);
    return {
      token: fakeToken(),
      person,
      activeAccountId: person.primaryAccountId,
    };
  },

  async register(payload: RegisterPayload): Promise<AuthResponse> {
    await delay();
    const person = personFromInput(payload, payload.role);
    return {
      token: fakeToken(),
      person,
      activeAccountId: person.primaryAccountId,
    };
  },

  /**
   * Link a second account (other role) to an existing Person. The mock
   * generates a stub profile from the Person's identity, the caller can
   * overwrite fields via the returned Account.
   */
  async linkAccount(
    person: Person,
    role: UserRole,
    draft: { name?: string; specialisms?: string[]; location?: string } = {},
  ): Promise<Account> {
    await delay(250);
    const name = draft.name?.trim() || person.identity.legalName || person.accounts[0]?.user.name || 'Itta User';
    const base = {
      id: `${role}-${person.id}-${Date.now().toString(36)}`,
      fashionId: buildFashionId('U', Math.floor(Math.random() * 9000) + 1000),
      name,
      email: person.email,
      location: draft.location || person.identity.city || 'Nigeria',
      createdAt: new Date().toISOString(),
    };
    const user: Client | Creator =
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
    return makeAccount(user, freshKyc());
  },

  async me(): Promise<null> {
    await delay(100);
    return null;
  },

  async logout(): Promise<void> {
    await delay(80);
  },
};
