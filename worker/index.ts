import type { ExecutionContext } from '@cloudflare/workers-types';
import { createApiApp } from './app';
import type { WorkerEnv } from './db-types';

const apiApp = createApiApp();

export default {
  async fetch(request: Request, env: WorkerEnv, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);

    // Handle /api/* via Hono
    if (url.pathname.startsWith('/api/')) {
      return apiApp.fetch(request, env, ctx);
    }

    // Serve static SPA assets (Workers with Static Assets handles SPA fallback)
    if (env.ASSETS) {
      const assetResponse = await env.ASSETS.fetch(request);
      if (url.pathname.startsWith('/admin')) {
        const headers = new Headers(assetResponse.headers);
        headers.set('X-Robots-Tag', 'noindex, nofollow');
        return new Response(assetResponse.body, {
          status: assetResponse.status,
          statusText: assetResponse.statusText,
          headers,
        });
      }
      return assetResponse;
    }

    return new Response('Not Found', { status: 404 });
  },
};
