# Jobsy

A job board you can run with your own company list.

Jobsy collects openings from company career portals, organizes software roles into a searchable feed, and sends applicants directly to the original posting. The scanner runs on your machine. The web app can run locally or on Cloudflare Workers with D1.

**Status: V1.** Local scanning and the core browsing experience are implemented. This is an early release; provider changes and unsupported career sites still need attention.

## What V1 includes

- Ashby, Greenhouse, Lever, Keka, and Gem adapters.
- Discovery of supported ATS boards embedded in external career pages.
- Software role categories, location and employment filters, keyword search, and pagination.
- Company pages, job descriptions, and direct application links.
- Stable job identities, first-seen timestamps, and closed-job tracking.
- Optional Cloudflare Web Analytics.

Workday and arbitrary JavaScript-rendered career portals are not supported in V1. External pages must expose a supported board or server-rendered JobPosting data.

## Get started

Use Bun 1.4 or newer.

```bash
bun install
```

Create `data/companies.json` with your own source records. The file contains a JSON array. Each record has these fields:

| Field | Meaning |
| --- | --- |
| `name` | Company display name |
| `slug` | Unique, stable company identifier |
| `careersUrl` | Official career board URL |
| `websiteUrl` | Company website, or an empty string |
| `linkedinUrl` | Company LinkedIn URL, or an empty string |
| `provider` | Optional: `ashby`, `greenhouse`, `lever`, `keka`, `gem`, or `external` |

Then run:

```bash
bun run scan
bun run dev
```

Open http://localhost:3000. No paid API or LLM key is required for local scans. A clone without source data builds successfully and displays an empty feed.

## How scanning works

Every run refreshes the selected company boards. Existing jobs must be checked again to detect edits and closures. Matching provider IDs update existing records and preserve their first-seen date.

The scanner reports new, changed, unchanged, reopened, and closed roles. Repeated source URLs within a run are skipped, and repeated job IDs are merged. A failed company scan preserves its previous roles. A successful complete board response marks absent roles closed; closed records remain for 30 days.

The current scanner does **not** skip network requests for previously known jobs or implement conditional HTTP caching. It avoids duplicate records, while refreshing board data.

Each local scan writes `data/scan-delta.json` with new, changed, reopened, and closed records from that run. Unchanged records are omitted, which keeps the optional AI review batch small. To replace a local test snapshot with the selected company list, use `--reset`. Reset is intentionally unavailable for remote D1 scans.

```bash
bun run scan --company=YOUR_COMPANY_SLUG
bun run scan --limit=10 --concurrency=2
bun run scan --reset
```

## Application

| Route | Contents |
| --- | --- |
| `/` | Up to 30 recent roles |
| `/jobs` | Searchable and filterable feed |
| `/jobs/[id]` | Job description and official application link |
| `/companies` | Company directory |
| `/companies/[slug]` | Company details and open roles |

Built with Next.js 16, React, Tailwind CSS, shadcn/Base UI, and TypeScript. Local development reads `data/jobs.local.json`. Production uses Cloudflare D1 with indexed queries and FTS5 search.

## Data ownership

This repository distributes the application source code. It does not distribute a company database, career URL collection, or scraped jobs. Supply your own sources; `data/` inputs and generated snapshots are ignored by Git.

The MIT license covers this project's code, not third-party job descriptions or company content. Public job pages remain publicly readable; there is no guarantee against scraping.

## Deployment

Follow [Deploy to Cloudflare](docs/CLOUDFLARE.md) to create D1, apply migrations, sync jobs, and deploy through OpenNext.

`.env.example` lists optional settings with empty values. Never put credentials in `NEXT_PUBLIC_*` variables: those values are exposed to visitors. Local scans do not require those settings.

## Development

```bash
bun run test
bun run lint
bun run typecheck
bun run build
```

[TEST.md](TEST.md) contains a short manual acceptance checklist. Tests use synthetic records; keep real source data out of fixtures, issues, and pull requests.

## V2 direction

Planned areas include Workday, more custom career portals, scheduled scans, additional job families, saved searches and alerts, and optional product analytics. HTTP caching and more efficient updates will be evaluated as datasets grow.

## License

[MIT](LICENSE). You can use, modify, and distribute the source under the license terms.
