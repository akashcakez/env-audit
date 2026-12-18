# Git contribution workflow

The project began as an import of a supplied source archive. Subsequent contributions should describe the actual work performed and use a separate feature or fix branch.

1. Branch from current main.
2. Implement a focused, reproducible change and write regression tests.
3. Run npm ci, npm test and npm run audit:self.
4. Open a pull request describing the change, why it matters, and test results.
5. Address actual review feedback and merge after checks pass.
6. Publish release notes and tags only for tested releases. Never claim external usage, reviews, or downloads without evidence.

Report reproducible bugs or security concerns using the repository's issue or security-reporting channels.
