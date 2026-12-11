import { defineConfig } from "drizzle-kit";

/**
 * `bun run db:generate` diffs lib/db/schema.ts against the last snapshot in
 * migrations/meta and writes the next numbered SQL file into migrations/,
 * which `wrangler d1 migrations apply` then applies locally or remotely.
 */
export default defineConfig({
  dialect: "sqlite",
  schema: "./lib/db/schema.ts",
  out: "./migrations",
  migrations: { prefix: "index" },
  strict: true,
  verbose: true,
});
