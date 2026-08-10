# Contributing

Thank you for helping make release checks more useful and less noisy.

## Before opening an issue

- Search existing issues and the [rule reference](docs/rules.md).
- Remove credentials, client names, private source code, and production data from reproductions.
- Prefer a minimal fixture that demonstrates the expected and actual result.

## Development workflow

```bash
npm ci
npm run typecheck
npm test
npm pack --dry-run
```

## Pull requests

Keep changes focused. New rules must include:

- A stable rule ID
- A clear severity and remediation
- Positive and negative test coverage
- Rule-reference documentation
- No network requirement or source upload

By participating, you agree to follow the [Code of Conduct](CODE_OF_CONDUCT.md).
