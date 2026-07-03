/* eslint-disable @typescript-eslint/no-empty-object-type */
/* eslint-disable @typescript-eslint/no-explicit-any */
import VueHook from 'alova/vue';
import { type ApiErrorPayload } from '../Exceptions/api-error';
import { type AxiosResponse, type AxiosResponseHeaders } from 'axios';
import { axiosRequestAdapter, type AlovaAxiosRequestConfig } from '@alova/adapter-axios';
import { createAlova, Method, type AlovaDefaultCacheAdapter, type AlovaGenerics } from 'alova';
import { RequestException } from '@/Exceptions/RequestException';
import type { ComputedRef, Ref, WatchSource } from 'vue';
import { ValidationException } from '@/Exceptions/ValidationException';
import { env } from '@/utils/system';
import { createClientTokenAuthentication } from 'alova/client';
import { clearToken, getActiveProfileId, getToken, setToken } from './token';

export interface ApiResponse<T> {
  data: T;
  message?: string;
}

const baseURL = env('VITE_API_URL', 'http://localhost:3000/');

let unauthorizedHandler: (() => void) | null = null;

export function setUnauthorizedHandler(handler: () => void) {
  unauthorizedHandler = handler;
}

export function getAuthToken(): string | null {
  try {
    return getToken();
  } catch {
    return null;
  }
}

function normaliseErrorPayload(
  response: AxiosResponse,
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

async function ResponseHandler<T>(
  response: AxiosResponse<any>,
  method: Method<
    AlovaGenerics<
      any,
      any,
      AlovaAxiosRequestConfig,
      AxiosResponse<any, any, {}>,
      AxiosResponseHeaders,
      AlovaDefaultCacheAdapter,
      AlovaDefaultCacheAdapter,
      {
        name: 'Vue';
        State: Ref<unknown, unknown>;
        Computed: ComputedRef<unknown>;
        Watched: object | WatchSource<unknown>;
        StateExport: Ref<unknown, unknown>;
        ComputedExport: ComputedRef<unknown>;
      }
    >
  >,
): Promise<any> {
  const data = normaliseErrorPayload(response, response.data);
  if (response.status === 422) {
    const { message = '', errors = {} } = data || {};
    throw new ValidationException(message, errors, response.status);
  } else if (response.status === 401) {
    if (method.config.meta?.handle401 !== 'local') {
      unauthorizedHandler?.();
    }

    throw new RequestException(
      data.message || 'Session expired',
      response.status,
      response.headers,
    );
  } else if (response.status >= 400) {
    if (response.status === 429) {
      // await persistRateLimitFromResponse(method, headers);
    }

    throw new RequestException(data.message, response.status, response.headers);
  }

  if (response.status === 204) return { data: undefined as T };

  return response.data;
}

const { onAuthRequired, onResponseRefreshToken } = createClientTokenAuthentication<
  typeof VueHook,
  typeof axiosRequestAdapter
>({
  // Drop the token on a logout request (matched by `authRole: 'logout'`).
  logout: {
    handler() {
      clearToken();
    },
  },
  // Persist the token from a login/register response (matched by `authRole: 'login'`).
  login: {
    handler(response) {
      if (response?.data?.token) setToken(response.data.token);
    },
  },
  // Attach the bearer to every authenticated request; login/logout requests skip it.
  // Also send the active-profile header (Phase 15A) so file uploads act as the
  // selected profile, matching the fetch client.
  assignToken(method) {
    const token = getToken();
    if (token) method.config.headers.Authorization = `Bearer ${token}`;
    const activeProfileId = getActiveProfileId();
    if (activeProfileId) method.config.headers['X-Itta-Profile'] = activeProfileId;
  },
  visitorMeta: {
    isVisitor: true,
  },
});

export const alova = createAlova({
  baseURL,
  statesHook: VueHook,
  requestAdapter: axiosRequestAdapter(),
  beforeRequest: onAuthRequired((method) => {
    method.config.headers = {
      Accept: 'application/json',
      ...method.config.headers,
    };
  }),
  responded: onResponseRefreshToken({
    onSuccess: ResponseHandler,
    onError: ResponseHandler,
  }),
});

export { useRequest, useWatcher, usePagination, useForm } from 'alova/client';
