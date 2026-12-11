<div align="center">

<img src="public/jobsy-logo.png" alt="Jobsy" width="88" height="88" />

# Jobsy

**Fresh jobs, straight from the source.**

Every role on Jobsy comes from a company's own career page. No reposts, no recruiters in between, no account to create.

[Browse the live job board](https://jobsy.aash7.xyz/)

<br />

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/home-dark.png" />
  <img src="docs/images/home-light.png" alt="The Jobsy home page: a search bar for job title, skill or company, quick filters, and the latest openings." width="100%" />
</picture>

</div>

<br />

## Why Jobsy

Job boards are full of the same listings, reposted until nobody knows which ones are still open. Jobsy reads company career pages directly, keeps only roles that are live right now, and sends you to the official posting when you apply.

- **Only live roles.** When a company takes a role down, it disappears from Jobsy too.
- **Straight to the source.** Every Apply button opens the company's own posting.
- **Early, not late.** New roles are flagged the day they appear, so you can apply before the rush.
- **Free and private.** No sign-up, no tracking profile. Bookmarks stay on your device.

## A quick tour

<table>
  <tr>
    <td width="50%"><img src="docs/images/jobs-light.png" alt="The job feed with filters for role, workplace, country and job type." /></td>
    <td width="50%"><img src="docs/images/job-light.png" alt="A job page with salary, location, the full description, company details and similar roles." /></td>
  </tr>
  <tr>
    <td><b>Search and filter.</b> Search by title, skill or company, then narrow by role, workplace, country, job type and how recently a role was posted.</td>
    <td><b>Everything on one page.</b> Salary when published, location, the full description, who to contact at the company, and similar roles to compare.</td>
  </tr>
</table>

<img src="docs/images/footer-scene.jpg" alt="The Jobsy footer: job scouts with binoculars standing in a meadow, looking toward a town." width="100%" />

**Also in Jobsy**

- Company pages with every open role, locations and the people to reach.
- Bookmarks you can come back to, and share links for LinkedIn, WhatsApp and X with rich previews.
- One-click reports for an expired job or a broken link, so the board stays accurate.
- Light and dark mode, keyboard-friendly navigation, and respect for reduced-motion settings.

<br />

---

<details>
<summary><b>Run your own board</b></summary>

<br />

Jobsy is open source. It reads Ashby, Greenhouse, Lever, Keka and Gem career boards.

```bash
bun install
cp .env.example .env.local   # set ADMIN_PASSWORD and ADMIN_SESSION_SECRET for the admin workspace
bun run dev                  # http://localhost:3000
```

A fresh clone starts with an empty board; this repository ships no company list or scraped jobs. Add your sources to `data/companies.json`, then run `bun run scan`.

The private admin workspace (`/admin`) lets you edit any job or company, triage visitor reports and suggestions, review analytics, and export CSV reports.

</details>

<details>
<summary><b>Under the hood</b></summary>

<br />

| Layer | Choice |
| --- | --- |
| App | Next.js 16 (App Router), React 19, TypeScript |
| UI | Tailwind CSS v4, shadcn/ui on Base UI, Geist |
| Hosting | Cloudflare Workers via OpenNext |
| Database | Cloudflare D1 (SQLite) with Drizzle ORM |
| Scanner | Bun script that reads career boards and syncs D1 |
| Tests | Vitest, including queries run against the real migrated schema |

**Database workflow.** The schema lives in [`lib/db/schema.ts`](lib/db/schema.ts). Change it, then:

```bash
bun run db:generate        # writes the next numbered migration into migrations/
bun run db:migrate:local   # apply to the local D1 database
bun run db:seed:local      # load data/jobs.local.json into local D1 (no scan)
bun run db:migrate:remote  # apply to production
```

A test fails if the Drizzle schema and the SQL migrations ever disagree.

**Checks before a change:** `bun run test`, `bun run lint`, `bun run typecheck`, `bun run build`.

See the [deployment guide](docs/deployment.md) for environment variables, Cloudflare setup and admin access.

</details>

<details>
<summary><b>Contributing</b></summary>

<br />

Bug reports, accessibility improvements and focused pull requests are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) first. Never include private source lists, personal contact data, credentials or scan snapshots.

</details>

<br />

<sub>Source code under the [MIT License](LICENSE). Company names, logos and job descriptions belong to their respective owners.</sub>
