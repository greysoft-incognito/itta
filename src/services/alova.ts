import { createAlova, Method, type AlovaDefaultCacheAdapter, type AlovaGenerics } from 'alova';
import adapterFetch, { type FetchRequestInit } from 'alova/fetch';
import VueHook from 'alova/vue';
import { ApiError, type ApiErrorPayload } from '../Exceptions/api-error';
import { useAuthStore } from '@/stores/auth';
import type { ComputedRef, Ref, WatchSource } from 'vue';
import { ValidationException } from '@/Exceptions/ValidationException';
import { RequestException } from '@/Exceptions/RequestException';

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

export function setUnauthorizedHandler (handler: () => void) {
  unauthorizedHandler = handler;
}

export function getAuthToken (): string | null {
  try {
    return useAuthStore().token;
  } catch {
    return null;
  }
}

function normaliseErrorPayload (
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

async function ResponseHandler<T> (response: Response, method: Method<AlovaGenerics<any, any, FetchRequestInit, Response, Headers, AlovaDefaultCacheAdapter, AlovaDefaultCacheAdapter, {
  name: "Vue";
  State: Ref<unknown, unknown>;
  Computed: ComputedRef<unknown>;
  Watched: object | WatchSource<unknown>;
  StateExport: Ref<unknown, unknown>;
  ComputedExport: ComputedRef<unknown>;
}>>): Promise<any> {
  const data = normaliseErrorPayload(response)
  if (response.status === 422) {
    const { message = '', errors = {} } = data || {};
    throw new ValidationException(message, errors, response.status);
  } else if (response.status === 401) {
    if (method.config.meta?.handle401 !== 'local') {
      unauthorizedHandler?.();
    }

    throw new RequestException(data.message || 'Session expired', response.status, response.headers);
  } else if (response.status >= 400) {
    if (response.status === 429) {
      // await persistRateLimitFromResponse(method, headers);
    }

    throw new RequestException(data.message, response.status, response.headers);
  }

  if (response.status === 204) return { data: undefined as T };

  return response.json();
}

export const alova = createAlova({
  baseURL,
  statesHook: VueHook,
  requestAdapter: adapterFetch(),
  beforeRequest (method) {
    const token = getAuthToken();
    method.config.headers = {
      Accept: 'application/json',
      ...method.config.headers,
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
  },
  responded: {
    onSuccess: ResponseHandler,
    onError: ResponseHandler
  },
});

export { useRequest, useWatcher, usePagination, useForm } from 'alova/client';
