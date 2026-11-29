# Test Jobsy locally

## Run the scanner and dashboard

1. Install dependencies.

   ```bash
   bun install
   ```

2. Add your private `data/companies.json` file, then scan one source.

   ```bash
   bun run scan:one
   ```

   The command prints a provider name and a saved role count. It updates `data/jobs.local.json`.

3. Scan all sample sources.

   ```bash
   bun run scan
   ```

   A custom source can report zero roles. That is valid when the page exposes no supported embedded board or server-rendered job data.

4. Start the dashboard.

   ```bash
   bun run dev
   ```

5. Open `http://localhost:3000`.

## Check the product

- Confirm that `/` shows recent roles.
- Search and filter on `/jobs`.
- Open one job and confirm that **Apply on company site** points to the official source.
- Open `/companies` and confirm that role counts match the scan output.
- Open one company and confirm that its career-page link works.

## Run code checks

```bash
bun run test
bun run lint
bun run typecheck
bun run build
```
