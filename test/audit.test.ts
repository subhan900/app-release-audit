import assert from "node:assert/strict";
import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import test from "node:test";
import { audit, shouldFail } from "../src/core/audit.js";

const fixtures = resolve(process.cwd(), "test", "fixtures");

test("Flutter audit identifies store and transport blockers", async () => {
  const report = await audit(resolve(fixtures, "flutter-risky"));
  const rules = new Set(report.findings.map((finding) => finding.ruleId));

  assert.deepEqual(report.projectKinds, ["flutter"]);
  assert.equal(rules.has("flutter/placeholder-identifier"), true);
  assert.equal(rules.has("flutter/android-debuggable-release"), true);
  assert.equal(rules.has("flutter/android-cleartext-traffic"), true);
  assert.equal(rules.has("security/local-endpoint"), true);
  assert.equal(shouldFail(report, "error"), true);
});

test("Vite audit detects public secret names and sensitive files", async () => {
  const report = await audit(resolve(fixtures, "vite-risky"));
  const rules = new Set(report.findings.map((finding) => finding.ruleId));

  assert.equal(report.projectKinds.includes("vite"), true);
  assert.equal(rules.has("web/public-secret-name"), true);
  assert.equal(rules.has("security/sensitive-file"), true);
  assert.equal(rules.has("web/missing-lockfile"), true);
});

test("A clean Vite fixture has no error-level findings", async () => {
  const report = await audit(resolve(fixtures, "vite-clean"));
  assert.equal(report.summary.errors, 0);
  assert.equal(report.findings.every((finding) => finding.fingerprint.length === 20), true);
});

test("Environment contracts catch undocumented and duplicate keys", async () => {
  const report = await audit(resolve(fixtures, "env-contract"));
  const environmentFindings = report.findings.filter((finding) => finding.ruleId === "config/env-contract");

  assert.equal(environmentFindings.some((finding) => finding.title === "Environment example key is duplicated"), true);
  assert.equal(environmentFindings.some((finding) => finding.title === "Referenced environment key is undocumented"), true);
});

test("A baseline suppresses findings by stable fingerprint", async () => {
  const target = resolve(fixtures, "vite-risky");
  const initial = await audit(target);
  const temporary = await mkdtemp(resolve(tmpdir(), "release-audit-"));
  const baselinePath = resolve(temporary, "baseline.json");
  await writeFile(baselinePath, JSON.stringify({
    schemaVersion: 1,
    generatedBy: "test",
    fingerprints: initial.findings.map((finding) => finding.fingerprint)
  }));

  const report = await audit(target, { baselinePath });
  assert.equal(report.findings.length, 0);
  assert.equal(report.summary.suppressed, initial.findings.length);
});
