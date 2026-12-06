# Contribute to Jobsy

Thank you for helping make job search simpler.

## Report a problem or propose an idea

Use the application’s **Resources → Raise an issue** or **Request a feature** for listing reports and product ideas. For code defects, open a GitHub issue with the expected behavior, actual behavior, and steps to reproduce.

Do not publish credentials, private company lists, personal contact details, or generated scan data. Report suspected security vulnerabilities privately to the repository owner rather than opening a public issue with exploit details.

## Make a change

1. Install Bun and run `bun install`.
2. Create a branch for one focused change.
3. Copy `.env.example` to `.env.local` if you need local configuration.
4. Implement the change using the existing components and styling.
5. Run `bun run typecheck` and `bun run lint`. Run focused tests for changed behavior and `bun run build` for route or rendering changes.
6. Open a pull request describing the problem, the change, and your validation.

Use synthetic test fixtures. Keep private data in ignored local files. Preserve keyboard navigation, mobile layouts, visible focus states, and source-backed job information. Avoid adding tracking or animations without a clear product need.

Admin access is disabled until its password and session secret are configured. Production also requires Cloudflare Access. See [deployment](docs/deployment.md).

## License

By contributing, you agree that your contribution is distributed under the project’s [MIT License](LICENSE).
