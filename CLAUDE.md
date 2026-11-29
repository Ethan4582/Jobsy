# Jobsy agent guide

Read the personal wiki first: `~/Desktop/Ethan/Ethan-Wiki/CLAUDE.md`. Jobsy project context belongs under `repos/jobsy/` in that wiki.

## Repository boundary

- Never commit `data/companies.json`, `data/jobs.local.json`, or any other company list, career URL list, scan output, or user data.
- Never commit `V1.md`, `V2.md`, or `ui-blueprint.md`. They are private planning records.
- Keep `.env`, `.env.local`, Cloudflare credentials, and generated SQL out of Git.
- The public repository may contain code, schema, safe templates, tests, and generic deployment instructions.

## Local workflow

1. Add private source data to `data/companies.json`.
2. Run `bun run scan` to create `data/jobs.local.json`.
3. Run `bun run dev` to inspect the dashboard.
4. Run `bun run test`, `bun run lint`, `bun run typecheck`, and `bun run build` before a code handoff.

## Architecture

- Bun runs the scanner.
- Next.js 16 renders the app.
- shadcn and Base UI provide shared controls.
- OpenNext deploys the app to Cloudflare Workers.
- Cloudflare D1 stores production data.

Before changing Next.js code, read the relevant guide in `node_modules/next/dist/docs/`. Keep public documentation in `README.md`, `TEST.md`, and `docs/`.
