import type { AxiosResponseHeaders, RawAxiosResponseHeaders } from 'axios';

export class RequestException extends Error {
  public statusCode: number;
  public headers: Headers | RawAxiosResponseHeaders | AxiosResponseHeaders | undefined;
  /** The error response body, for fields beyond the message (e.g. `reason`). */
  public body: Record<string, unknown> | undefined;

  constructor(
    message: string,
    statusCode: number,
    headers?: Headers | RawAxiosResponseHeaders | AxiosResponseHeaders,
    body?: Record<string, unknown>,
  ) {
    super(message);
    this.name = 'RequestException';
    this.statusCode = statusCode;
    this.headers = headers;
    this.body = body;
  }

  getHeader(name: string) {
    if (this.isAxiosHeader(this.headers)) {
      return this.headers[name] ?? undefined;
    }

    return this.headers?.get(name) ?? undefined;
  }

  private isAxiosHeader(header: unknown): header is RawAxiosResponseHeaders | AxiosResponseHeaders {
    return !!this.headers && typeof this.headers === 'object';
  }
}
