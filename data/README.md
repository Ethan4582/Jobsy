# Local scanner data

This directory is private. Git ignores every file here except this guide.

To run a scan, create `companies.json` with an array of company records. Each record needs `name`, `slug`, `careersUrl`, `websiteUrl`, and `linkedinUrl`. `provider` is optional and accepts `ashby`, `greenhouse`, `lever`, `keka`, `gem`, or `external`.

`bun run scan` writes `jobs.local.json`. The local dashboard reads that file in development. Neither file belongs in Git.

Each scan also writes `scan-delta.json` with new, changed, reopened, and closed records only. Use `--reset` to replace the local snapshot with the companies selected for that run. Reset is intentionally unavailable for D1 scans.
