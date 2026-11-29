# Jobsy

Jobsy is a self-hosted job scanner for software roles. It reads official company career pages, normalizes jobs from common applicant-tracking systems, and presents a focused feed with direct links back to the original application page.

## V1 status

V1 is a working local-first product. It includes:

- adapters for Ashby, Greenhouse, Lever, Keka, and compatible external career pages;
- a Bun scanner that tracks first-seen, last-seen, and closed jobs;
- a Next.js dashboard with search, filters, company pages, and job details;
- a Cloudflare Workers and D1 deployment path; and
- Vitest coverage for normalization, provider detection, and scan merging.

V1 intentionally focuses on software and software-adjacent roles. Workday, client-only custom portals, saved searches, alerts, other job families, and product analytics are future work.

## Privacy boundary

The source-company list, career URLs, scan output, and private planning notes do not belong in this repository. They remain in the local `data/` directory, which Git ignores. The scanner and local dashboard can read those files, but no public clone includes them.

Read [data/README.md](./data/README.md) before adding local scanner data. Read [CLAUDE.md](./CLAUDE.md) before asking an agent to change Jobsy.

## Run locally

Install Bun 1.4 or newer, then install dependencies.

```bash
bun install
```

Add your private `data/companies.json` file. Then scan the sources and start the dashboard.

```bash
bun run scan
bun run dev
```

Open `http://localhost:3000`. The dashboard reads the local `data/jobs.local.json` snapshot during development.

Use [TEST.md](./TEST.md) for the acceptance check.

## Commands

| Command | Result |
| --- | --- |
| `bun run scan:one` | Scan the first local company record |
| `bun run scan` | Scan the private company list |
| `bun run dev` | Start the local dashboard |
| `bun run test` | Run the Vitest suite |
| `bun run lint` | Run ESLint |
| `bun run typecheck` | Check TypeScript |
| `bun run build` | Build the Next.js app |
| `bun run db:migrate:local` | Apply the D1 schema to local Wrangler state |
| `bun run scan:d1` | Scan locally and sync the snapshot to remote D1 |
| `bun run deploy` | Build and deploy the Cloudflare Worker |

## Production shape

The local scanner stays separate from the public app. It can update Cloudflare D1 with `bun run scan:d1`. The Next.js application uses OpenNext to run on Cloudflare Workers, where it reads D1 through the `DB` binding.

Copy `.env.example` to `.env.local` when you need Cloudflare access, creator links, or Web Analytics. Keep all values local or in Cloudflare settings. The repository contains variable names only.

For deployment, use [docs/CLOUDFLARE.md](./docs/CLOUDFLARE.md).

## V2 direction

V2 can add a Workday adapter, custom client-rendered portal adapters, scheduled scans, more job families, saved searches, notifications, and intentional product analytics. V1 exists to prove the scan quality and daily workflow before adding those systems.
