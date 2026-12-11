# Deploy Jobsy to Cloudflare

Use the maintained [deployment guide](deployment.md) for resource setup, environment variables, migrations, and launch checks.

Production admin requires Cloudflare Access, a password, a signed session, and rate limiting. The guide also covers Turnstile for public feedback, the admin inbox for issues, suggestions, and feature requests, and how admin edits survive scans.

Public HTML remains publicly readable. Cloudflare edge protections can reduce scraping and abusive traffic; they cannot make a public job board impossible to scrape.
