import { alova, type ApiResponse } from 'src/services/alova';
import type { CustomerProfile, FashioneerProfile } from 'src/types/domain';

export type FashioneerProfileResponse = Omit<FashioneerProfile, 'specialties'> & {
  specialties?: string[] | string | undefined;
};

function parseStringArray (value: FashioneerProfileResponse['specialties']): string[] | undefined {
  if (!value) return undefined;
  if (Array.isArray(value)) return value;

  try {
    const parsed = JSON.parse(value) as unknown;
    return Array.isArray(parsed) ? parsed.map(String) : undefined;
  } catch {
    return undefined;
  }
}

export function normalizeFashioneerProfile (profile: FashioneerProfileResponse): FashioneerProfile {
  const { specialties: rawSpecialties, ...rest } = profile;
  const specialties = parseStringArray(rawSpecialties);

  return {
    ...rest,
    ...(specialties ? { specialties } : {}),
  };
}

export const profileApi = {
  fetchCustomerProfile (id: string) {
    return alova.Get(`/customer/profile/${encodeURIComponent(id)}`, {
      transform: (e: ApiResponse<CustomerProfile>) => e.data as CustomerProfile | null,
    });
  },
  fetchCurrentCustomerProfile () {
    return alova.Get('/customer-profiles', {
      transform: (e: ApiResponse<CustomerProfile[]>) => e.data[0] ?? null,
    });
  },
  fetchFashioneerProfile (id: string) {
    return alova.Get(`/fashioneers/${encodeURIComponent(id)}`, {
      transform: (e: ApiResponse<FashioneerProfileResponse>) => normalizeFashioneerProfile(e.data) as FashioneerProfile | null,
    });
  },
  fetchCurrentFashioneerProfile (userId: string) {
    return alova.Get(`/fashioneers?userId=${encodeURIComponent(userId)}`, {
      transform: (e: ApiResponse<FashioneerProfileResponse[]>) => {
        return normalizeFashioneerProfile(e.data[0]! ?? {})
      },
    });
  },
  fetchFashioneerProfiles () {
    return alova.Get('/fashioneers', {
      transform: (e: ApiResponse<FashioneerProfileResponse[]>) => e.data.map(normalizeFashioneerProfile),
    });
  },
  fetchTopFashioneerProfiles () {
    return alova.Get('/fashioneers?filter=top', {
      transform: (e: ApiResponse<FashioneerProfileResponse[]>) => e.data.map(normalizeFashioneerProfile),
    });
  },
  updateCustomerProfile (payload: Partial<CustomerProfile>) {
    return alova.Put(`/customer-profiles/${payload.id}`, payload, {
      transform: (e: ApiResponse<CustomerProfile>) => e.data,
    });
  },
  updateFashioneerProfile (payload: Partial<FashioneerProfile>) {
    return alova.Put(`/fashioneers/${payload.id}`, payload, {
      transform: (e: ApiResponse<FashioneerProfile>) => e.data,
    });
  },
};
