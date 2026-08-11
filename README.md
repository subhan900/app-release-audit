# App Release Audit

[![CI](https://github.com/subhan900/app-release-audit/actions/workflows/ci.yml/badge.svg)](https://github.com/subhan900/app-release-audit/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-111827.svg)](LICENSE)

A deterministic release-readiness CLI for Flutter, Vite, React, and Node applications. It catches configuration mistakes that are easy to miss in review but expensive after a store submission or production deploy.

```bash
npm install --save-dev https://github.com/subhan900/app-release-audit/releases/download/v0.2.0/app-release-audit-0.2.0.tgz
npx app-release-audit .
```

The audit runs locally, makes no network requests, uploads no source code, and produces stable finding fingerprints for CI baselines.

## Why this exists

Dependency scanners answer whether a package has a known vulnerability. App Release Audit answers a different question: **is this repository configured like something you can safely ship?**

It checks application boundaries across web and mobile projects, including:

- Placeholder Android and iOS application identifiers
- Debuggable Android release builds and unsafe transport exceptions
- Credential-bearing files inside the scanned tree
- Client-prefixed environment variables that are named like secrets
- Development hosts and cleartext application endpoints
- Environment variables referenced by code but missing from a redacted `.env.example` contract
- Duplicate keys in `.env.example`, `.env.sample`, and `.env.template` files
- Missing release versions, build scripts, lockfiles, CI, and security policies
- Individual media assets above a configurable release budget

See the complete [rule reference](docs/rules.md).

## Environment contracts

The audit checks common Node and Flutter environment access patterns, including `import.meta.env`, `process.env`, `String.fromEnvironment`, and dotenv lookups. It does not read or upload secret values. Keep only variable names and safe placeholders in `.env.example` or `.env.template`; real environment files remain release blockers.

## Install and run

Install the current immutable release archive from GitHub:

```bash
npm install --save-dev https://github.com/subhan900/app-release-audit/releases/download/v0.2.0/app-release-audit-0.2.0.tgz
```

```json
{
  "scripts": {
    "release:audit": "app-release-audit . --strict"
  }
}
```

Node.js 20 or newer is required. Flutter itself is not required because native project files are inspected statically.

An npm registry package is planned after registry authentication is configured. The versioned GitHub release archive above is the supported path today.

## Reports for people and CI

Terminal report:

```bash
app-release-audit .
```

Machine-readable report:

```bash
app-release-audit . --format json --output release-audit.json
```

Pull-request summary:

```bash
app-release-audit . --format markdown --output release-audit.md
```

Exit codes are stable:

| Code | Meaning |
| --- | --- |
| `0` | No finding met the configured failure threshold |
| `1` | One or more findings met the failure threshold |
| `2` | Invalid arguments, configuration, baseline, or target |

## Policy as code

Add `release-audit.config.json` at the project root:

```json
{
  "$schema": "https://raw.githubusercontent.com/subhan900/app-release-audit/main/release-audit.schema.json",
  "failOn": "error",
  "assetLimitBytes": 1500000,
  "exclude": [
    ".git/**",
    "node_modules/**",
    "dist/**",
    "build/**",
    "coverage/**",
    ".dart_tool/**",
    "test/fixtures/**"
  ],
  "ignore": [
    {
      "rule": "security/local-endpoint",
      "path": "lib/dev/**",
      "reason": "Development flavor is excluded from release builds",
      "expires": "2026-12-31"
    }
  ]
}
```

Expired ignore entries stop suppressing findings automatically. This keeps exceptions reviewable instead of turning them into permanent blind spots.

## Baseline existing findings

Adopting a release gate does not require fixing every historical issue in the first pull request.

```bash
app-release-audit . --write-baseline .release-audit-baseline.json --fail-on never
app-release-audit . --baseline .release-audit-baseline.json --strict
```

Only fingerprints that already exist in the baseline are suppressed; newly introduced findings still fail CI.

## GitHub Actions

```yaml
name: Release audit

on:
  pull_request:
  push:
    branches: [main]

jobs:
  audit:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with:
          node-version: 22
          cache: npm
      - run: npm ci
      - run: npx app-release-audit . --strict
```

For dependency changes in pull requests, the repository also includes a GitHub Dependency Review workflow that blocks newly introduced high-severity vulnerabilities.

## Library API

The scanner and reporters are also exported for build tooling:

```ts
import { audit, renderReport, shouldFail } from "app-release-audit";

const report = await audit("./apps/mobile", { baselinePath: "known.json" });
process.stdout.write(renderReport(report, "markdown"));
process.exitCode = shouldFail(report, "error") ? 1 : 0;
```

## Design principles

- **Local by default:** source and configuration never leave the machine.
- **Deterministic:** the same files and policy produce the same finding identities.
- **Actionable:** every finding includes a remediation and source location when available.
- **Adoptable:** baselines allow teams to block regressions before clearing historical debt.
- **Conservative:** rules target release risks with a clear, reviewable signal.

## Development

```bash
npm ci
npm run typecheck
npm test
npm pack --dry-run
```

The test suite uses realistic Flutter and Vite fixtures and requires no network or platform SDK.

## Contributing and security

Bug reports and narrowly scoped rules are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request. Please report suspected vulnerabilities through the private process described in [SECURITY.md](SECURITY.md).

## License

[MIT](LICENSE)
