/* eslint-disable @typescript-eslint/no-explicit-any */
import { createAlova, Method, type AlovaDefaultCacheAdapter, type AlovaGenerics } from 'alova';
import adapterFetch, { type FetchRequestInit } from 'alova/fetch';
import VueHook, { type VueHookExportType } from 'alova/vue';
import { type ApiErrorPayload } from '../Exceptions/api-error';
import type { ComputedRef, Ref, WatchSource } from 'vue';
import { ValidationException } from '@/Exceptions/ValidationException';
import { RequestException } from '@/Exceptions/RequestException';
import { env } from '@/utils/system';
import { createClientTokenAuthentication } from 'alova/client';
import { clearToken, getActiveProfileId, getToken, setToken } from './token';

export interface ApiResponse<T> {
  data: T;
  message?: string;
}

/** Pagination metadata as serialized by the backend (resora, camelCase). */
export interface PageMeta {
  to: number;
  from: number;
  total: number;
  perPage: number;
  lastPage: number;
  currentPage: number;
}

/**
 * A paginated list envelope. Methods backing `usePagination` return THIS (no
 * `transform`) so the hook can read `data` + `meta.total`. Pair the Method with
 * `usePagination(handler, { data: r => r.data, total: r => r.meta.total })`.
 */
export interface Paginated<T> {
  status: string;
  message: string;
  code: number;
  data: T[];
  meta: PageMeta;
}

/** Query params `usePagination` appends to a list request. */
export interface PageParams {
  page?: number;
  perPage?: number;
}

const baseURL = env('VITE_API_URL', 'http://localhost:3000/');

let unauthorizedHandler: (() => void) | null = () => {
  clearToken();
};

export function setUnauthorizedHandler(handler: () => void) {
  unauthorizedHandler = handler;
}

export function getAuthToken(): string | null {
  return getToken();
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

async function ResponseHandler<T>(
  response: Response,
  method: Method<
    AlovaGenerics<
      any,
      any,
      FetchRequestInit,
      Response,
      Headers,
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
  // A 204 has no body, so there is nothing to parse: `response.json()` would
  // throw on it and turn a successful delete into an error.
  if (response.status === 204) return { data: undefined as T };

  const payload = await response.json();
  const data = normaliseErrorPayload(response, payload);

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

    throw new RequestException(
      data.message,
      response.status,
      response.headers,
      payload && typeof payload === 'object' ? (payload as Record<string, unknown>) : undefined,
    );
  }

  return payload;
}

/**
 * alova's `onError` gets the thrown error, not a Response, when the request never
 * completes (offline, DNS, CORS). Rethrow it as is so callers see the network
 * error (`userErrorMessage` maps it) instead of a crash on `response.json`.
 */
function ErrorHandler(error: unknown, method: Parameters<typeof ResponseHandler>[1]): Promise<any> {
  if (error instanceof Response) return ResponseHandler(error, method);

  throw error;
}

const { onAuthRequired, onResponseRefreshToken } = createClientTokenAuthentication({
  // Persist the token from a login/register response (matched by method meta
  // `authRole: 'login'`). Read a clone so `ResponseHandler` can still read the body.
  login: {
    async handler(response) {
      try {
        const payload = await response.clone().json();
        if (payload?.token) setToken(payload.token);
      } catch {
        /* non-JSON / no token in body, nothing to persist */
      }
    },
  },
  // Drop the token on a logout request (matched by `authRole: 'logout'`).
  logout: {
    handler() {
      clearToken();
    },
  },
  // Attach the bearer to every authenticated request; login/logout requests skip it.
  // Also send the active-profile header (Phase 15A) so the backend acts as the
  // selected profile, including a curator's many tailors, keyed per device.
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
  beforeRequest: onAuthRequired((method) => {
    method.config.headers = {
      Accept: 'application/json',
      ...method.config.headers,
    };
  }),
  responded: onResponseRefreshToken({
    onSuccess: ResponseHandler,
    onError: ErrorHandler,
  }),
});

export { useRequest, useWatcher, usePagination, useForm } from 'alova/client';
