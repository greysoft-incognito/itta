import { ApiClient } from './ApiClient';
import { MetaRewriter } from './MetaRewriter';
import { PreviewResolver } from './PreviewResolver';

interface Env {
  ASSETS: Fetcher;
  API_URL: string;
}

// Runs only for the paths listed in `assets.run_worker_first`. Every one of them
// is a client route, so each is answered with the SPA shell plus its preview tags.
export default {
  async fetch(request, env): Promise<Response> {
    if (request.method !== 'GET' && request.method !== 'HEAD') return env.ASSETS.fetch(request);

    const url = new URL(request.url);
    const resolver = new PreviewResolver(new ApiClient(env.API_URL));

    const [shell, preview] = await Promise.all([
      env.ASSETS.fetch(new URL('/', url)),
      resolver.resolve(url.pathname),
    ]);

    return new MetaRewriter(url, preview).transform(shell);
  },
} satisfies ExportedHandler<Env>;
