export type ApiFieldErrors = string[] | Record<string, string | string[]>;

export interface ApiErrorPayload {
  status: string;
  code: number;
  message: string;
  errors?: ApiFieldErrors | undefined;
}

export class ApiError extends Error {
  readonly payload: ApiErrorPayload;
  readonly statusCode: number;

  constructor(payload: ApiErrorPayload, statusCode = payload.code) {
    super(payload.message);
    this.name = 'ApiError';
    this.payload = payload;
    this.statusCode = statusCode;
  }

  get code () {
    return this.payload.code;
  }

  get status () {
    return this.payload.status;
  }

  get errors () {
    return this.payload.errors;
  }

  messagesFor (field?: string | string[]) {
    return getApiErrorMessages(this, field);
  }
}

export function isApiError (error: unknown): error is ApiError {
  return error instanceof ApiError;
}

export function getApiErrorMessages (error: unknown, field?: string | string[]) {
  const payload = normalizeApiErrorPayload(error);
  if (!payload) return [];

  const fields = Array.isArray(field) ? field : field ? [field] : [];
  const errors = payload.errors;

  if (fields.length && errors && !Array.isArray(errors)) {
    return fields.flatMap((key) => normalizeMessages(errors[key]));
  }

  if (fields.length) return [];

  if (Array.isArray(errors)) {
    return errors.length ? errors : [payload.message];
  }

  if (errors) {
    return [payload.message];
  }

  return [payload.message];
}

export function normalizeApiErrorPayload (error: unknown): ApiErrorPayload | null {
  if (error instanceof ApiError) return error.payload;

  if (isApiErrorPayload(error)) return error;

  if (error instanceof Error) {
    return {
      status: 'error',
      code: 0,
      message: error.message,
    };
  }

  if (typeof error === 'string') {
    return {
      status: 'error',
      code: 0,
      message: error,
    };
  }

  return null;
}

function isApiErrorPayload (value: unknown): value is ApiErrorPayload {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<ApiErrorPayload>;

  return (
    typeof candidate.status === 'string' &&
    typeof candidate.code === 'number' &&
    typeof candidate.message === 'string'
  );
}

function normalizeMessages (value: string | string[] | undefined) {
  if (!value) return [];
  if (Array.isArray(value)) return value;
  return [value];
}
