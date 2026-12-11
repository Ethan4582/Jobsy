# Deploy Jobsy on Cloudflare

Start with the short, ordered checklist in [`deployment.empty`](../deployment.empty). It deliberately puts URL-dependent setup (Turnstile, Access, and Web Analytics) after the first deployment.

This guide covers the public job board, visitor feedback, and the private admin workspace. No private sources or production credentials are included in the repository.

## Prepare local data

Install Bun, then run `bun install`. Copy `.env.example` to `.env.local`.

Create an ignored `data/companies.json` containing your own array of source records. Each record needs `name`, a unique `slug`, `careersUrl`, `websiteUrl`, and `linkedinUrl`. Empty website and LinkedIn strings are allowed. The optional `provider` is `ashby`, `greenhouse`, `lever`, `keka`, `gem`, or `external`.

Run `bun run scan` to create the local job snapshot. Run `bun run dev` to browse it. Local scans need no paid AI key. Keep `data/`, local environment files, scan output, and private planning documents out of Git.

## Create Cloudflare resources

1. In **Workers & Pages → D1**, create a database named `jobsy-db`. Copy its database ID into `wrangler.jsonc` and `CLOUDFLARE_D1_DATABASE_ID`.
2. In **R2 Object Storage**, create a bucket for company logos. Replace the bucket placeholder in `wrangler.jsonc`. Set its public base URL only if you enable public logo hosting.
3. In **Turnstile**, create a managed widget for your production hostname. Set its site key and secret below. Production issue and feature-request forms require Turnstile.
4. In **Web Analytics**, add the site if you want traffic measurement. Copy the beacon token. Visitor traffic stays in Cloudflare’s dashboard; the admin analytics screen reports on board data (roles added and closed, categories, locations, listing quality, scan health, and feedback volume).
5. In **Zero Trust → Access → Applications**, create a self-hosted application protecting both `/admin` (and all nested paths) and `/admin-login` on your hostname. Allow only your own identity/email; do not add an Everyone or bypass policy. Require your identity provider’s MFA where available. Copy the team domain and Application Audience (AUD).
6. In **Security → WAF**, add rate-limiting/challenge rules for `/admin*` and public feedback POST requests as supported by your Cloudflare plan. Access must run before visitors reach the private application. The Worker also applies an approximate, per-Cloudflare-location limit of 120 admin requests per minute per IP and password attempts to 5 per IP per 15 minutes, plus a shared 50-attempt limit.

The application verifies Access JWT signatures and audience before showing production admin or its password screen. Missing configuration fails closed. Password authentication alone is not a DDoS defense: Cloudflare Access and edge protection are required for production admin.

## Set configuration

For Cloudflare Git builds, set the build command to `bun run build` and the deploy command to `npx wrangler deploy`. The build command runs OpenNext, which writes the compiled config and Worker bundle that Wrangler deploys. A plain `next build` does not create those files.

Public values prefixed with `NEXT_PUBLIC_` must be present at build time. Worker secrets must also exist at runtime. Use `.env.local` for local commands; use `bunx wrangler secret put NAME` for production secrets. Do not paste secret values into source files or commit `.env.local`.

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Production HTTPS origin; used by canonical URLs, sitemap, and Turnstile hostname validation |
| `ADMIN_PASSWORD` | Unique admin password, 16–256 characters |
| `ADMIN_SESSION_SECRET` | Random signing secret, at least 32 characters |
| `ADMIN_ACCESS_TEAM_DOMAIN` | Team domain such as `your-team.cloudflareaccess.com`, without a scheme or slash |
| `ADMIN_ACCESS_AUD` | Access application audience |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Public managed-widget site key |
| `TURNSTILE_SECRET_KEY` | Widget secret for server-side validation |
| `CLOUDFLARE_ACCOUNT_ID` | Cloudflare account ID for deployment and scan commands |
| `CLOUDFLARE_API_TOKEN` | Scoped token for deployment/D1 operations; keep on the operator machine or CI |
| `CLOUDFLARE_D1_DATABASE_ID` | D1 database ID for scan commands |
| `CLOUDFLARE_R2_BUCKET_NAME` | Logo bucket name for operator tooling |
| `NEXT_PUBLIC_R2_PUBLIC_BASE_URL` | Optional public logo origin |
| `NEXT_PUBLIC_CLOUDFLARE_WEB_ANALYTICS_TOKEN` | Optional analytics beacon token |
| `NEXT_PUBLIC_CREATOR_GITHUB_URL` | Optional GitHub link override |
| `NEXT_PUBLIC_CREATOR_LINKEDIN_URL` | Optional LinkedIn link |
| `NEXT_PUBLIC_CREATOR_TWITTER_URL` | Optional Twitter link override |

Cloudflare’s [rate-limiting binding](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/) is approximate; D1 enforces the password-attempt counter across instances.

The Worker uses `DB`, `LOGOS`, `ASSETS`, and `ADMIN_REQUEST_LIMITER` bindings defined in `wrangler.jsonc`. Its admin request limiter uses namespace `1001`; choose another namespace if it conflicts with an existing limiter in your account. Neither production secrets nor an AI API key belongs in public variables.

Set the private runtime values with:

```bash
bunx wrangler secret put ADMIN_PASSWORD
bunx wrangler secret put ADMIN_SESSION_SECRET
bunx wrangler secret put ADMIN_ACCESS_TEAM_DOMAIN
bunx wrangler secret put ADMIN_ACCESS_AUD
bunx wrangler secret put TURNSTILE_SECRET_KEY
```

Generate the session secret using a password manager or `openssl rand -hex 32`. Rotating either the password or signing secret invalidates existing sessions. Sessions last eight hours and use HTTP-only, secure, SameSite=Strict cookies in production.

## Apply migrations and publish

1. Run `bun run db:migrate:remote` to apply all migrations, including issues, feature requests, login counters, and `0007_admin_workflows.sql` (triage status for feedback and the company-suggestion queue). Apply it before deploying this version: the admin inbox and `/submit` read and write its columns. `0008_scan_runs.sql` adds the `scan_runs` log the scanner writes after each D1 sync; the footer shows the newest row (new jobs, new companies, finish time) and estimates those figures from first-seen times until the first logged scan. `0009_issue_context.sql` stores the reported link and Jobsy page on each issue report.

   Schema changes are made in `lib/db/schema.ts` (Drizzle ORM) and turned into the next numbered migration with `bun run db:generate`; never edit an applied migration. `bun run db:seed:local` loads the local snapshot into the local D1 database so `bun run preview` can be exercised against real data.
2. Run `bun run scan:d1` to populate your production database from your private sources.
3. Run `bun run typecheck`, the affected tests, and `bun run build`.
4. Add your custom hostname under Worker **Settings → Domains & Routes**, or declare the custom-domain route in Wrangler. The repository disables `workers.dev` and preview URLs so there is no alternate unprotected public hostname. Configure the custom domain before launch.
5. Run `bun run deploy` to build and deploy the OpenNext Worker.
6. Confirm Access blocks an unauthorized visitor on both admin paths. Sign in through Access and the password form, and check that sign-out removes access to admin pages.
7. Submit one issue, one feature request, and one company suggestion. Confirm each appears in its admin inbox and can be resolved. Confirm `/sitemap.xml` uses your production hostname and submit it in Google Search Console.

Without production credentials these steps cannot verify live bindings, Access policies, Turnstile, or edge rules. Complete these checks before sharing the site publicly.

## Current admin scope

- **Overview and analytics.** KPIs with week-over-week change, a roles-added trend (daily, weekly, monthly), role mix, listing quality, posting dates, closures, and breakdowns by country, workplace, employment type, platform, and company.
- **Jobs and companies.** Search and filter every tracked role, edit any field (title, status, category, location, pay, links, posted date, description), and close or reopen roles. Company profiles, links, logo URL, and contacts are editable too.
- **Edits survive scans.** Each change is stored as a field-level override in `content_overrides` and applied to the live row immediately. `bun run scan:d1` re-applies every override after syncing, so scanned data never overwrites an admin edit. **Edit history** lists every override; reverting one returns the field to its scanned value on the next scan.
- **Inbox.** Flags & reports (open, resolved, dismissed; a report about an open role can close it in one step), company suggestions from `/submit` (pending, added, rejected), and feature requests (new, planned, in progress, shipped, declined). Queues show the latest 300 records.
- **Reports & exports.** A 7, 30, or 90-day summary plus CSV exports of jobs, companies, feedback, and edits. Exports require an admin session and neutralise spreadsheet formulas.

Logo uploads to R2 and traffic dashboard import are not connected; set a logo by URL instead.

In `next dev`, admin edits and triage state are written to Git-ignored files under `data/` (`admin-overrides.local.json`, `admin-state.local.json`, `submissions.jsonl`), and **Add to sources** appends a suggestion to `data/companies.json`.

Failed login counters are stored in D1. Old expired counters can be cleaned periodically with `DELETE FROM admin_login_limits WHERE expires_at < <current Unix milliseconds>`. Do not delete active counters during an incident.

## Verify social previews

Job pages expose a dynamic PNG at `/jobs/[company]/[externalId]/social-image`. The page's Open Graph and Twitter metadata point to this image. The card uses available source metadata and the public domain; absent job details stay omitted.

Share text uses the role and job URL. `NEXT_PUBLIC_SITE_URL` pins the public origin; when absent, job shares and previews detect the request hostname. Configure the public origin for consistent canonical URLs across the entire site. Preview crawlers need public access to both the page and its image. Social platforms cache cards and control when they appear; localhost cannot produce an externally fetched preview.
