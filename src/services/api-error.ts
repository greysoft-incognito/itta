export interface ApiErrorPayload {
  status: string;
  code: number;
  message: string;
  errors?: Record<string, string[]>;
}

export class ApiError extends Error {
  public readonly payload: ApiErrorPayload;
  public readonly httpStatus: number;

  constructor(payload: ApiErrorPayload, httpStatus: number) {
    super(payload.message);
    this.name = 'ApiError';
    this.payload = payload;
    this.httpStatus = httpStatus;
  }
}
