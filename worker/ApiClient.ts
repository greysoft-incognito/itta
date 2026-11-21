type Data = { [key: string]: unknown };

/** Reads public API resources for previews, giving up quickly so a slow API never holds the page. */
export class ApiClient {
  constructor(
    private readonly baseUrl: string,
    private readonly timeoutMs = 2000,
    private readonly cacheTtl = 300,
  ) {}

  /** Returns the resource's `data` object, or null on any failure. */
  async get(path: string): Promise<Data | null> {
    try {
      const response = await fetch(`${this.baseUrl}${path}`, {
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(this.timeoutMs),
        cf: { cacheTtl: this.cacheTtl, cacheEverything: true },
      });

      if (!response.ok) return null;

      const body = await response.json<{ data?: unknown }>();

      return isRecord(body.data) ? body.data : null;
    } catch {
      return null;
    }
  }
}

export function isRecord(value: unknown): value is Data {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
