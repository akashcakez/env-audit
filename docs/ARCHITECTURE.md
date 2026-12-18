# Architecture Overview

`env-audit` is structured into three decoupled layers with zero third-party runtime dependencies:

1. **Core Engine (`packages/core/`)**
   - `schema.ts` — Type definitions for schema rules and structured `AuditResult` diagnostics.
   - `parser.ts` — Line-aware `.env` parser and multi-language static source scanner (`process.env`, `os.getenv`, `os.Getenv`).
   - `redactor.ts` — Heuristic and explicit secret-masking utilities to prevent accidental credential leaks in CI logs.
   - `validator.ts` — Pure validation engine evaluating parsed `.env` entries against `EnvSchema`.

2. **CLI Layer (`cli/`)**
   - Subcommands (`audit`, `init`, `diff`, `docs`) built directly on Node.js standard library modules (`node:fs`, `node:process`).
   - Pluggable reporters (`table`, `json`, `github`) formatting `AuditResult` without duplicating validation logic.

3. **GitHub Action Integration (`action/`)**
   - Composite `action.yml` and `entrypoint.ts` emitting workflow commands (`::error file=...::`) and rich Markdown tables to `$GITHUB_STEP_SUMMARY`.
