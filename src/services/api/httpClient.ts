export interface ApiResponse<T> {
  data: T;
  message?: string;
}

const authTokenKey = 'itta_api_token';
const baseUrl = process.env.API_URL ?? 'http://localhost:3000/api';

async function request<T>(path: string, options: RequestInit = {}): Promise<ApiResponse<T>> {
  const token = localStorage.getItem(authTokenKey);
  const headers = new Headers(options.headers);

  if (!headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    throw new Error(`Request failed with ${response.status}`);
  }

  const data = (await response.json()) as ApiResponse<T>;
  return data;
}

export const httpClient = {
  setAuthToken(token: string | null) {
    if (token) {
      localStorage.setItem(authTokenKey, token);
      return;
    }
    localStorage.removeItem(authTokenKey);
  },
  getAuthToken() {
    return localStorage.getItem(authTokenKey);
  },
  get<T>(path: string) {
    return request<T>(path);
  },
  post<T>(path: string, body: unknown) {
    return request<T>(path, {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
  put<T>(path: string, body: unknown) {
    return request<T>(path, {
      method: 'PUT',
      body: JSON.stringify(body),
    });
  },
  delete<T>(path: string, body?: unknown) {
    const options: RequestInit = { method: 'DELETE' };

    if (body) {
      options.body = JSON.stringify(body);
    }

    return request<T>(path, options);
  },
};
