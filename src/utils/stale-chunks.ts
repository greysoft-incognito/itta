import type { Router } from 'vue-router';

// Recovers from page chunks that no longer exist on the server, which
// happens when a tab opened before a deploy navigates to a page it has
// not loaded yet. One full reload per session fetches the new build;
// a second failure is left to the normal error path to avoid a loop.
export class StaleChunkRecovery {
  private static readonly RELOADED_KEY = 'itta:stale-chunk-reload';

  private static readonly PATTERNS = [
    /Failed to fetch dynamically imported module/i,
    /error loading dynamically imported module/i,
    /Importing a module script failed/i,
    /Unable to preload CSS/i,
  ];

  constructor(private readonly router: Router) {}

  install(): void {
    window.addEventListener('vite:preloadError', (event) => {
      if (this.reload(window.location.href)) event.preventDefault();
    });

    this.router.onError((err, to) => {
      if (this.isStaleChunk(err)) this.reload(to.fullPath);
    });

    this.router.afterEach((_to, _from, failure) => {
      if (!failure) this.forget();
    });
  }

  private isStaleChunk(err: unknown): boolean {
    const message = err instanceof Error ? err.message : String(err);

    return StaleChunkRecovery.PATTERNS.some((pattern) => pattern.test(message));
  }

  private reload(target: string): boolean {
    try {
      if (sessionStorage.getItem(StaleChunkRecovery.RELOADED_KEY)) return false;
      sessionStorage.setItem(StaleChunkRecovery.RELOADED_KEY, '1');
    } catch {
      return false;
    }

    window.location.assign(target);

    return true;
  }

  private forget(): void {
    try {
      sessionStorage.removeItem(StaleChunkRecovery.RELOADED_KEY);
    } catch {
      // Storage blocked, nothing to clear.
    }
  }
}
