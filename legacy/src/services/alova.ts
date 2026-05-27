import { createAlova, type AlovaDefaultCacheAdapter } from 'alova';
import adapterFetch from 'alova/fetch';
import type { FetchRequestInit } from 'alova/fetch';
import VueHook from 'alova/vue';
import type { VueHookExportType } from 'alova/vue';
import {
  useForm,
  usePagination,
  useRequest,
  useWatcher,
} from 'alova/client';
import { ApiError, type ApiErrorPayload } from './api/apiError';
import { useAuthStore } from 'src/stores/auth-store';

export interface ApiResponse<T> {
  data: T;
  message?: string;
}

export const authTokenKey = 'itta_api_token';

const baseURL = (import.meta.env.API_ENV === 'dev'
  ? import.meta.env.VITE_DEV_API_URL ?? process.env.DEV_API_URL
  : (
    import.meta.env.API_ENV === 'prod'
      ? import.meta.env.VITE_PROD_API_URL ?? process.env.PROD_API_URL
      : import.meta.env.VITE_API_URL ?? process.env.API_URL
  )) ?? 'http://localhost:3000/api'

const allowRequest = true;
let unauthorizedHandler: (() => void) | null = null;

export function setUnauthorizedHandler (handler: () => void) {
  unauthorizedHandler = handler;
}

function handleUnauthorizedResponse (response: Response) {
  if (response.status === 401) {
    unauthorizedHandler?.();
  }
}

export function getAuthToken () {
  try {
    return useAuthStore().token;
  } catch {
    return null;
  }
}

function normalizeErrorPayload (response: Response, payload?: Partial<ApiErrorPayload>): ApiErrorPayload {
  const fallback = {
    status: 'error',
    code: response.status,
    message: response.statusText || 'Request failed',
  };

  const apiError: ApiErrorPayload = {
    status: typeof payload?.status === 'string' ? payload.status : fallback.status,
    code: typeof payload?.code === 'number' ? payload.code : fallback.code,
    message: typeof payload?.message === 'string' ? payload.message : fallback.message,
  };

  if (payload?.errors) {
    apiError.errors = payload.errors;
  }

  return apiError;
}

async function parseApiResponse<T> (response: Response): Promise<ApiResponse<T>> {
  if (response.status === 204) {
    return { data: undefined as T };
  }

  let payload: unknown;

  try {
    payload = await response.json();
  } catch {
    if (!response.ok) {
      handleUnauthorizedResponse(response);
      throw new ApiError(normalizeErrorPayload(response), response.status);
    }
    return { data: undefined as T };
  }

  if (!response.ok) {
    handleUnauthorizedResponse(response);
    throw new ApiError(normalizeErrorPayload(response, payload as Partial<ApiErrorPayload>), response.status);
  }

  return payload as ApiResponse<T>;
}

export const alova = createAlova<
  FetchRequestInit,
  Response,
  Headers,
  AlovaDefaultCacheAdapter,
  AlovaDefaultCacheAdapter,
  VueHookExportType<unknown>
>({
  baseURL,
  statesHook: VueHook,
  requestAdapter: adapterFetch(),
  beforeRequest (method) {
    const token = getAuthToken();

    method.config.headers = {
      ...method.config.headers,
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
  },
  responded: {
    onSuccess: parseApiResponse,
    onError (error) {
      throw error;
    },
  },
});

export const passThroughMiddleware = (_: unknown, next: () => void) => allowRequest && next();

export const authRequiredMiddleware = (_: unknown, next: () => void) => Boolean(getAuthToken()) && next();

export { useForm, usePagination, useRequest, useWatcher };
