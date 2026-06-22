# Itta frontend — data-fetching conventions

These rules govern how the app talks to the `itta-api` backend during the Phase 10
migration (replacing the mock services in `src/services/api/*`). Follow them for
every new or migrated API call.

## 1. Always go through Alova

All HTTP access goes through **Alova** — never call `fetch`/`axios` directly in a
component, store, or service, and never reintroduce mock data or `setTimeout`
delays. Two Alova instances live in `src/services`:

| Instance        | Import             | Adapter                | Use for                                                                                                                                                                                                                                           |
| --------------- | ------------------ | ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Fetch (default) | `@/services/alova` | `alova/fetch`          | Every normal JSON request (GET/POST/PUT/PATCH/DELETE with JSON bodies).                                                                                                                                                                           |
| Axios           | `@/services/axios` | `@alova/adapter-axios` | **Only** requests that submit `FormData` containing files (avatars, KYC selfies, portfolio media, **order/garment review photos**, and any other image upload). The axios adapter serializes multipart uploads correctly; the fetch one does not. |

Both files re-export the client hooks (`useRequest`, `useWatcher`, `usePagination`,
`useForm`) and both attach the auth token + normalize errors. A Method must be
created from the instance you need; pick the instance by the rule above.

### Images are uploaded as files, never sent as data URLs

Never base64/data-URL an image into a JSON body (no `FileReader.readAsDataURL`).
Every image — avatars, review photos, post/design images, KYC selfies, portfolio
media — is uploaded as a real file through the **axios** instance (`FormData`),
and the backend returns a URL. Entities then store and send that **URL string**,
not the image bytes. `PhotoUploader` uploads on selection and emits URLs; the
generic endpoint is `POST /me/uploads` (avatars use the dedicated `POST /me/avatar`).

## 2. Services define Methods; components consume them with the right hook

`src/services/api/*.ts` is the single source of API definitions. Each service
exports **typed Method factories** (functions returning an Alova `Method`) — keep
the existing exported payload/response interfaces (`LoginPayload`, `AuthResponse`,
…) and replace the mock body with a Method. Components/stores then bind that
Method with the **appropriate** Alova client hook — never `await alova.Get(...)`
ad hoc in a component when a hook fits.

```ts
// src/services/api/creators.ts
import { alova } from '@/services/alova';
import type { ApiResponse } from '@/services/alova';
import type { Creator } from '@/types/domain';

export const creatorsApi = {
  // Method factory — no request fires until a hook/await uses it.
  detail: (id: string) => alova.Get<ApiResponse<Creator>>(`/creators/${id}`),
  list: (params: { page: number; perPage: number }) =>
    alova.Get<ApiResponse<Creator[]>>('/creators', { params }),
};
```

### Hook decision table

| Situation                                                                                   | Hook                                | Notes                                                                     |
| ------------------------------------------------------------------------------------------- | ----------------------------------- | ------------------------------------------------------------------------- |
| Load data on mount / fire an action where you are **not** submitting user-entered form data | `useRequest`                        | Use `immediate: false` + `send()` for on-demand actions (e.g. a button).  |
| Submitting a form (login, create post, settings, **file uploads via the axios instance**)   | `useForm`                           | Owns form state, validation gating, reset, draft persistence, multi-step. |
| Paginated or infinite lists                                                                 | `usePagination`                     | Drives `page`/`pageSize`/`total`; don't hand-roll paging state.           |
| Re-request when reactive inputs change (search box, filter chips)                           | `useWatcher`                        | Debounce search inputs.                                                   |
| File upload with progress UI                                                                | `useUploader`                       | Pair with the **axios** instance.                                         |
| Dependent/sequential requests (A then B with A's result)                                    | `useSerialRequest` / `useSQRequest` |                                                                           |
| Polling / refresh on focus or network recovery                                              | `useAutoRequest`                    |                                                                           |
| Auto-retry on transient failure                                                             | `useRetriableRequest`               |                                                                           |
| OTP/resend countdown                                                                        | `useCaptcha`                        |                                                                           |
| Prefetch or force-refresh cache without binding state                                       | `useFetcher`                        |                                                                           |

Reach for the most specific hook that fits; only fall back to `useRequest` when no
specialized hook applies. Import hooks from `alova/client` (or the instance
re-export); they work with a Method from **either** instance.

## 3. Response envelope and errors

The backend wraps every success as `{ status, message, code, data }`. The response
handler returns that envelope, so type Methods as `ApiResponse<T>` and read
`response.data`, or add a Method `transform` to unwrap to `T`:

```ts
list: () => alova.Get<Creator[]>('/creators', {
  transform: (res: ApiResponse<Creator[]>) => res.data,
}),
```

Errors are already normalized and thrown by the instances — do not parse status
codes in components:

- **422** → `ValidationException` (carries `message` + field `errors`). Surface field
  errors in forms.
- **401** → `RequestException`; the global unauthorized handler runs unless the Method
  sets `meta.handle401 = 'local'` (use that for login, where a 401 is an in-form error).
- Other `>= 400` → `RequestException` (`message`, `status`, `headers`).

Catch these in `useForm`/`useRequest` `onError`, or let the global handler manage
session expiry.

## 4. Migration checklist (per mock service)

1. Replace the mock body with typed Method factories hitting the real route; keep the
   exported types so callers don't change shape.
2. Update each caller to bind the Method with the hook from the decision table.
3. Use the **axios** instance for any `FormData`-with-file request.
4. Remove the mock data import and any `delay()`/fake-id helpers once nothing uses them.
5. Verify against the backend route (method, path, request/response shape) before wiring.
