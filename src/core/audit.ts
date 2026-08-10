import { readFile, stat } from "node:fs/promises";
import { isAbsolute, resolve } from "node:path";
import { loadBaseline, loadConfig } from "./config.js";
import { withFingerprint } from "./fingerprint.js";
import { matchesGlob } from "./glob.js";
import { buildInventory } from "./inventory.js";
import { detectProjectKinds } from "./projects.js";
import type { AuditOptions, AuditReport, Finding, InventoryFile, Severity } from "./types.js";
import { rules } from "../rules/index.js";

const severityOrder: Record<Severity, number> = { error: 0, warning: 1, info: 2 };

function activeIgnore(rule: string, file: string | undefined, ignore: { rule: string; path?: string; expires?: string }[]): boolean {
  const today = new Date().toISOString().slice(0, 10);
  return ignore.some((entry) => {
    if (entry.rule !== rule && entry.rule !== "*") return false;
    if (entry.expires && entry.expires < today) return false;
    if (!entry.path) return true;
    return file ? matchesGlob(file, entry.path) : false;
  });
}

export async function audit(target = ".", options: AuditOptions = {}): Promise<AuditReport> {
  const startedAt = performance.now();
  const base = options.cwd ?? process.cwd();
  const root = resolve(base, target);
  const metadata = await stat(root);
  if (!metadata.isDirectory()) throw new Error(`Audit target is not a directory: ${root}`);

  const config = await loadConfig(root, options.configPath);
  const files = await buildInventory(root, config.exclude);
  const textCache = new Map<string, string | undefined>();
  const readText = async (file: InventoryFile): Promise<string | undefined> => {
    if (textCache.has(file.absolutePath)) return textCache.get(file.absolutePath);
    if (file.size > 1_000_000) {
      textCache.set(file.absolutePath, undefined);
      return undefined;
    }
    try {
      const text = await readFile(file.absolutePath, "utf8");
      if (text.includes("\0")) {
        textCache.set(file.absolutePath, undefined);
        return undefined;
      }
      textCache.set(file.absolutePath, text);
      return text;
    } catch {
      textCache.set(file.absolutePath, undefined);
      return undefined;
    }
  };

  const projectKinds = await detectProjectKinds(files, readText);
  const drafts = (await Promise.all(rules.map((rule) => rule.run({ root, files, projectKinds, config, readText })))).flat();
  const ignored = drafts.filter((finding) => activeIgnore(finding.ruleId, finding.file, config.ignore));
  let findings = drafts
    .filter((finding) => !activeIgnore(finding.ruleId, finding.file, config.ignore))
    .map(withFingerprint);

  let baselineSuppressed = 0;
  if (options.baselinePath) {
    const baselinePath = isAbsolute(options.baselinePath) ? options.baselinePath : resolve(base, options.baselinePath);
    const baseline = await loadBaseline(baselinePath);
    const fingerprints = new Set(baseline.fingerprints);
    baselineSuppressed = findings.filter((finding) => fingerprints.has(finding.fingerprint)).length;
    findings = findings.filter((finding) => !fingerprints.has(finding.fingerprint));
  }

  findings.sort((left: Finding, right: Finding) =>
    severityOrder[left.severity] - severityOrder[right.severity]
    || (left.file ?? "").localeCompare(right.file ?? "")
    || left.ruleId.localeCompare(right.ruleId)
  );

  return {
    schemaVersion: 1,
    toolVersion: options.toolVersion ?? "0.0.0-development",
    target: root,
    projectKinds,
    findings,
    summary: {
      errors: findings.filter((finding) => finding.severity === "error").length,
      warnings: findings.filter((finding) => finding.severity === "warning").length,
      info: findings.filter((finding) => finding.severity === "info").length,
      suppressed: ignored.length + baselineSuppressed,
      filesScanned: files.length,
      durationMs: Math.round((performance.now() - startedAt) * 100) / 100
    }
  };
}

export function shouldFail(report: AuditReport, threshold: Severity | "never"): boolean {
  if (threshold === "never") return false;
  const rank: Record<Severity, number> = { info: 0, warning: 1, error: 2 };
  return report.findings.some((finding) => rank[finding.severity] >= rank[threshold]);
}
