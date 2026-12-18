# Contributing to env-audit

Thank you for helping improve `env-audit`!

## Development Setup

1. Ensure Node.js **20+** is installed (`node -v`).
2. Install dev dependencies:
   ```bash
   npm install
   ```
3. Run the TypeScript build and unit test suite:
   ```bash
   npm test
   ```
4. Verify self-audit passes:
   ```bash
   npm run audit:self
   ```

## Security & Secret Hygiene

Because `env-audit` processes sensitive `.env` files, any pull request modifying `packages/core/redactor.ts`, `validator.ts`, or `cli/reporters/` **must** include unit tests verifying that raw secret values never appear in error messages, JSON diagnostics, or GitHub Action annotations.

## Pull Request Process

- Create a dedicated branch (`feat/...`, `fix/...`, `docs/...`) from `main`.
- Use Conventional Commit messages (e.g., `feat(core): add IPv6 CIDR rule`).
- Ensure `npm test` passes across Node 20 and Node 22 before requesting review.
