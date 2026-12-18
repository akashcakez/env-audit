# env-audit

Zero-runtime-dependency CLI and GitHub Action for `.env` schema validation, secret-redacted CI diagnostics, and environment drift detection.

## Why `env-audit`?

Missing environment variables, mismatched types, and accidentally logged secrets remain among the most common deployment failures across Node.js, Python, Go, and container pipelines. `env-audit` validates `.env` and `.env.example` files against a declarative JSON schema while automatically redacting sensitive values in terminal logs and GitHub Pull Request annotations.

## Quick Start

This project is preparing its first public release. Install from this source checkout until the npm package is published.

```bash
# Install dependencies and build
npm install
npm run build

# Bootstrap a schema from an existing .env.example
node dist/cli/index.js init --env .env.example --out env.schema.json

# Validate an environment file
node dist/cli/index.js audit --schema env.schema.json --env .env --strict

# Compare two environment files for key drift
node dist/cli/index.js diff .env.example .env.staging

# Generate a Markdown documentation table from your schema
node dist/cli/index.js docs --schema env.schema.json
```

## GitHub Action Usage

```yaml
- name: Validate environment schema
  uses: akashcakez/env-audit/action@v1.0.0
  with:
    schema-path: env.schema.example.json
    env-file: .env.example
    strict: "true"
```

For security, diagnostic outputs omit actual environment values, including undeclared values. The example above requires a published release tag.

## Exit Codes

- `0` — Validation passed with zero errors.
- `1` — Validation failed (missing required keys, type mismatch, or strict drift).
- `2` — Configuration or CLI usage error (missing schema/env file or invalid JSON).

## Development

Run `npm ci`, `npm test`, and `npm run audit:self` before submitting changes. The initial project is a source import with security and packaging improvements; external adoption is not yet measured.

## License

MIT
