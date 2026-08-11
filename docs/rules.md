# Rule reference

Rules are intentionally small and framework-aware. A rule reports a finding; it never modifies the audited repository.

| Rule | Default severity | Purpose |
| --- | --- | --- |
| `project/readme` | warning | Requires a root project overview and usage guidance |
| `project/license` | warning | Requires an explicit reuse license |
| `project/ci` | info | Reports a missing standard GitHub Actions CI workflow |
| `project/security-policy` | info | Reports a missing private vulnerability-reporting policy |
| `project/version` | warning/error | Validates npm and Flutter release versions and manifest syntax |
| `security/sensitive-file` | error | Detects environment, signing, private-key, and service-account files |
| `security/local-endpoint` | warning | Detects localhost and emulator-only hosts in release source/config |
| `security/insecure-http` | warning | Detects cleartext application endpoints |
| `config/env-contract` | warning | Checks referenced environment keys against a redacted example contract and detects duplicate example keys |
| `flutter/placeholder-identifier` | error | Detects `com.example` and `org.example` app identifiers |
| `flutter/android-debuggable-release` | error | Detects debuggable Android release build types |
| `flutter/android-cleartext-traffic` | warning | Detects globally enabled Android cleartext traffic |
| `flutter/ios-arbitrary-loads` | error | Detects globally disabled App Transport Security |
| `web/public-secret-name` | error | Detects secret-like names exposed by public client prefixes |
| `web/missing-lockfile` | warning | Requires deterministic Node dependency resolution |
| `web/missing-build-script` | warning | Requires a shared release build command |
| `assets/oversized` | warning | Enforces a configurable per-asset size budget |

## Suppression policy

An ignore may target a rule globally or one path glob. Object-form ignores should include a reason and expiry date so reviewers can understand the exception. Once the expiry date passes, the finding becomes active again.

Baselines are different: they hold stable finding fingerprints and are useful when adopting the tool in an existing repository. Regenerating a baseline should be treated as a reviewed policy change.

## Proposing a rule

A new rule should:

1. Identify a concrete release or deployment risk.
2. Avoid requiring network access.
3. Include a focused positive and negative fixture.
4. Produce a specific remediation.
5. Avoid reporting ordinary test or generated files unless explicitly designed to do so.
