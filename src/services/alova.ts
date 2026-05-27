import { createAlova } from 'alova';
import adapterFetch from 'alova/fetch';
import VueHook from 'alova/vue';
import { ApiError, type ApiErrorPayload } from './api-error';
import { useAuthStore } from '@/stores/auth';

export interface ApiResponse<T> {
  data: T;
  message?: string;
}

const baseURL =
  (import.meta.env.API_ENV === 'dev'
    ? import.meta.env.VITE_DEV_API_URL
    : import.meta.env.API_ENV === 'prod'
      ? import.meta.env.VITE_PROD_API_URL
      : import.meta.env.VITE_API_URL) ?? 'http://localhost:3000/api';

let unauthorizedHandler: (() => void) | null = null;

export function setUnauthorizedHandler(handler: () => void) {
  unauthorizedHandler = handler;
}

export function getAuthToken(): string | null {
  try {
    return useAuthStore().token;
  } catch {
    return null;
  }
}

function normaliseErrorPayload(
  response: Response,
  payload?: Partial<ApiErrorPayload>,
): ApiErrorPayload {
  return {
    status: typeof payload?.status === 'string' ? payload.status : 'error',
    code: typeof payload?.code === 'number' ? payload.code : response.status,
    message:
      typeof payload?.message === 'string'
        ? payload.message
        : response.statusText || 'Request failed',
    errors: payload?.errors,
  };
}

async function parseApiResponse<T>(response: Response): Promise<ApiResponse<T>> {
  if (response.status === 204) return { data: undefined as T };

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    if (!response.ok) {
      if (response.status === 401) unauthorizedHandler?.();
      throw new ApiError(normaliseErrorPayload(response), response.status);
    }
    return { data: undefined as T };
  }

  if (!response.ok) {
    if (response.status === 401) unauthorizedHandler?.();
    throw new ApiError(
      normaliseErrorPayload(response, payload as Partial<ApiErrorPayload>),
      response.status,
    );
  }

  return payload as ApiResponse<T>;
}

export const alova = createAlova({
  baseURL,
  statesHook: VueHook,
  requestAdapter: adapterFetch(),
  beforeRequest(method) {
    const token = getAuthToken();
    method.config.headers = {
      Accept: 'application/json',
      ...method.config.headers,
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
  },
  responded: {
    onSuccess: parseApiResponse,
    onError(error) {
      throw error;
    },
  },
});

export { useRequest, useWatcher, usePagination, useForm } from 'alova/client';
