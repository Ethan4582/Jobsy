# Deploy Jobsy to Cloudflare

Deploy only after the checks in [TEST.md](../TEST.md) pass.

## Create the D1 database

1. Sign in to Wrangler.

   ```bash
   bunx wrangler login
   ```

2. Create the database.

   ```bash
   bunx wrangler d1 create jobsy-db
   ```

3. Replace `replace-with-d1-database-id` in `wrangler.jsonc` with the returned database ID.

4. Apply the migration.

   ```bash
   bun run db:migrate:remote
   ```

## Load jobs and deploy

1. Scan your private company list and write the snapshot to D1.

   ```bash
   bun run scan:d1
   ```

2. Set the public values from `.env.example` in the Cloudflare Worker settings. Leave any unused creator link empty.

3. Deploy the app.

   ```bash
   bun run deploy
   ```

4. Set `NEXT_PUBLIC_SITE_URL` to the deployed URL, then deploy again.

## Turn on the V1 protections

- Enable Cloudflare Web Analytics and set `NEXT_PUBLIC_CLOUDFLARE_WEB_ANALYTICS_TOKEN`.
- Enable Bot Fight Mode.
- Add rate limits for repeated requests to `/jobs` and `/companies`.
- Keep the public app free of bulk job-export endpoints.

These controls reduce automated extraction. They cannot make public HTML impossible to scrape.
