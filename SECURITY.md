# Security policy

## Reporting a vulnerability

Please do not include actual environment values, credentials, access tokens or private configuration files in public issues or pull requests.

For a suspected secret disclosure, command injection, or unsafe file operation, use [GitHub private vulnerability reporting](https://github.com/akashcakez/env-audit/security/advisories/new) if available. If it is unavailable, open a public issue requesting a private reporting channel without including exploit details or sensitive information.

Provide the affected version, platform, a minimal reproduction using entirely synthetic values and the expected versus observed behavior. There is no guaranteed response SLA.

## Scope

The CLI reads local environment files to validate configuration. It is not a secret scanner, a sandbox or a substitute for credential rotation. Avoid supplying untrusted schemas or actual credentials to public CI runs.
