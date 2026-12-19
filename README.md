# env-audit

[![npm version](https://img.shields.io/npm/v/%40akashcakez%2Fenv-audit)](https://www.npmjs.com/package/@akashcakez/env-audit) [![npm downloads](https://img.shields.io/npm/dm/%40akashcakez%2Fenv-audit)](https://www.npmjs.com/package/@akashcakez/env-audit)

Zero-runtime-dependency CLI and GitHub Action for `.env` schema validation, secret-redacted CI diagnostics, and environment drift detection.

## Why `env-audit`?

Missing environment variables, mismatched types, and accidentally logged secrets remain among the most common deployment failures across Node.js, Python, Go, and container pipelines. `env-audit` validates `.env` and `.env.example` files against a declarative JSON schema while automatically redacting sensitive values in terminal logs and GitHub Pull Request annotations.

## Quick Start

Install the published package (Node.js 20 or newer):

```bash
npm install -g @akashcakez/env-audit
```

Or run without a global installation using `npx @akashcakez/env-audit --help`.

```bash
# Bootstrap a schema from an existing .env.example
env-audit init --env .env.example --out env.schema.json

# Validate an environment file
env-audit audit --schema env.schema.json --env .env --strict

# Compare two environment files for key drift
env-audit diff .env.example .env.staging

# Generate a Markdown documentation table from your schema
env-audit docs --schema env.schema.json
```

On the main branch, `init` refuses to overwrite an existing schema unless you explicitly pass `--force`; it also supports quoted values followed by inline comments and multiline quoted values. The published v1.0.0 package does not yet include these fixes.

## GitHub Action Usage

```yaml
- uses: actions/checkout@v4
- name: Validate environment schema
  uses: akashcakez/env-audit@v1.0.0
  with:
    schema-path: env.schema.example.json
    env-file: .env.example
    strict: "true"
```

For security, diagnostic outputs omit actual environment values, including undeclared values. The example uses the published v1.0.0 release tag.

## Exit Codes

- `0` — Validation passed with zero errors.
- `1` — Validation failed (missing required keys, type mismatch, or strict drift).
- `2` — Configuration or CLI usage error (missing schema/env file or invalid JSON).

## Development

For development from source, run `npm ci`, `npm test`, and `npm run audit:self` before submitting changes. See [CONTRIBUTING.md](CONTRIBUTING.md) for development guidelines. For potential security vulnerabilities, see [SECURITY.md](SECURITY.md). External adoption is not yet measured.

## License

MIT
