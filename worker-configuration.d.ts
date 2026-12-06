/// <reference types="@cloudflare/workers-types" />

interface CloudflareEnv {
  DB: D1Database;
  ADMIN_REQUEST_LIMITER: { limit(options: { key: string }): Promise<{ success: boolean }> };
  ASSETS: Fetcher;
}
