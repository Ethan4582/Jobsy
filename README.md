# Jobsy

**Fresh jobs, straight from the source.**

Jobsy brings openings from company career pages into one clean place. Find a role, read the full description, and continue to the original posting when you’re ready to apply. Free to browse, with no account required.

## Find your next role

- Search by title, company, or skill, then narrow results by workplace, country, role, and job type.
- Read company profiles and source-backed job details, including compensation when published.
- Bookmark jobs on your device and return to them later.
- Report outdated listings or suggest a feature through Resources.
- Switch between light and dark mode from the header.

Job information can change. The company’s original posting is the source of truth. Bookmarks stay in the current browser and do not sync between devices.

## Run your own board

Jobsy is open source and built with Next.js, React, and TypeScript. It supports Ashby, Greenhouse, Lever, Keka, and Gem career boards.

```bash
bun install
cp .env.example .env.local
bun run dev
```

Open [localhost:3000](http://localhost:3000). A fresh clone starts with an empty board. Supply your own sources to populate it; this repository includes no company database or scraped jobs.

See the [deployment guide](docs/deployment.md) for source setup, environment variables, Cloudflare hosting, and private admin access. The private admin workspace lets you edit any job or company, triage visitor reports and suggestions, review board analytics, and export CSV reports.

## Contribute

Bug reports, accessibility improvements, and focused pull requests are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) before making a change. Never include private source lists, personal contact data, credentials, or scan snapshots in a contribution.

## License

Jobsy’s source code is available under the [MIT License](LICENSE). Company logos, job descriptions, and other third-party content remain the property of their respective owners.
