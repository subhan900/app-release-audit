# Changelog

All notable changes are documented here. The project follows [Semantic Versioning](https://semver.org/).

## [0.2.0] - 2026-08-11

### Added

- Environment contract checks for Node and Flutter projects
- Duplicate-key detection for redacted environment example files
- GitHub Dependency Review workflow for pull requests

## [0.1.1] - 2026-08-10

### Changed

- Use a versioned GitHub release archive as the supported installation path
- Remove the Git-only prepare hook so hardened npm environments can install the prebuilt CLI without approving package scripts

## [0.1.0] - 2026-08-10

### Added

- Deterministic audits for Flutter, Vite, React, and Node repositories
- Store identifier, release transport, credential-file, environment, endpoint, metadata, and asset-budget rules
- Pretty, JSON, and Markdown reports
- Stable CI exit codes and configurable failure thresholds
- Expiring path-level ignores and fingerprint baselines
- Programmatic audit and reporting API
