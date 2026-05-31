// Mock auth — frontend is entirely self-contained (no backend wiring).
// Two demo presets (Sewee + Fashioner) match real mock data so the rest of
// the app feels "owned" once you log in.

import type { UserRole, Sewee, Fashioner } from '@/types/domain';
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
  role: UserRole;
  user: Sewee | Fashioner;
}

const delay = (ms = 350) => new Promise((r) => setTimeout(r, ms));
const fakeToken = () =>
  `mock.${Date.now().toString(36)}.${Math.random().toString(36).slice(2, 10)}`;

// Demo presets — these emails sign you straight into a fully populated profile.
export const DEMO_EMAILS = {
  sewee: 'sewee@itta.demo',
  fashioner: 'fashioner@itta.demo',
} as const;
export const DEMO_PASSWORD = 'demo';

const demoSewee: Sewee = {
  id: 'sewee-me',
  fashionId: buildFashionId('U', 9001),
  role: 'sewee',
  name: 'Amina Okoye',
  email: DEMO_EMAILS.sewee,
  location: 'Lagos, Nigeria',
  createdAt: '2025-09-01T00:00:00Z',
  plusSubscriber: false,
  followerCount: 42,
};

// Matches mockFashioners[0] so the Fashioner side feels like that fashioner's account
const demoFashioner: Fashioner = {
  id: 'fash-001',
  fashionId: buildFashionId('U', 1001),
  role: 'fashioner',
  name: 'Aisha Kalu',
  email: DEMO_EMAILS.fashioner,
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

function inferRole(email: string, fallback: UserRole): UserRole {
  const e = email.toLowerCase();
  if (e === DEMO_EMAILS.fashioner) return 'fashioner';
  if (e === DEMO_EMAILS.sewee) return 'sewee';
  // Heuristic for any-email login: treat emails containing "fashion" as fashioner
  if (e.includes('fashion') || e.includes('tailor') || e.includes('designer')) return 'fashioner';
  return fallback;
}

function userFromInput(payload: LoginPayload | RegisterPayload, role: UserRole): Sewee | Fashioner {
  // Use the demo profile when the user signs in with the demo email
  if (payload.email.toLowerCase() === DEMO_EMAILS.sewee) return demoSewee;
  if (payload.email.toLowerCase() === DEMO_EMAILS.fashioner) return demoFashioner;

  const id = `mock-${payload.email.toLowerCase().split('@')[0]}`;
  const name = 'name' in payload && payload.name
    ? payload.name
    : payload.email.split('@')[0]?.replace(/[._-]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) || 'Itta User';

  const base = {
    id,
    fashionId: buildFashionId('U', Math.floor(Math.random() * 9000) + 1000),
    name,
    email: payload.email,
    location: 'Nigeria',
    createdAt: new Date().toISOString(),
  };

  if (role === 'fashioner') {
    return {
      ...base,
      role: 'fashioner',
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
    role: 'sewee',
    plusSubscriber: false,
  };
}

export const authApi = {
  async login(payload: LoginPayload, expectedRole: UserRole = 'sewee'): Promise<AuthResponse> {
    await delay();
    const role = inferRole(payload.email, expectedRole);
    return {
      token: fakeToken(),
      role,
      user: userFromInput(payload, role),
    };
  },

  async register(payload: RegisterPayload): Promise<AuthResponse> {
    await delay();
    return {
      token: fakeToken(),
      role: payload.role,
      user: userFromInput(payload, payload.role),
    };
  },

  async me(): Promise<null> {
    // No-op for mock — the auth store hydrates from persisted state.
    await delay(100);
    return null;
  },

  async logout(): Promise<void> {
    await delay(80);
  },
};
