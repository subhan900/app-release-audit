import type { AuditReport } from "../core/types.js";

const labels = { error: "ERROR", warning: "WARN ", info: "INFO " } as const;

export function renderPretty(report: AuditReport): string {
  const lines = [
    `App Release Audit ${report.toolVersion}`,
    `Target: ${report.target}`,
    `Detected: ${report.projectKinds.join(", ")}`,
    ""
  ];

  if (report.findings.length === 0) {
    lines.push("No active release findings.");
  } else {
    for (const finding of report.findings) {
      const location = finding.file ? ` ${finding.file}${finding.line ? `:${finding.line}` : ""}` : "";
      lines.push(`${labels[finding.severity]}  ${finding.ruleId}${location}`);
      lines.push(`       ${finding.title}: ${finding.message}`);
      lines.push(`       Fix: ${finding.help}`);
      lines.push(`       Fingerprint: ${finding.fingerprint}`, "");
    }
  }

  const summary = report.summary;
  lines.push(
    `Summary: ${summary.errors} error(s), ${summary.warnings} warning(s), ${summary.info} info, ${summary.suppressed} suppressed`,
    `Scanned ${summary.filesScanned} files in ${summary.durationMs} ms`
  );
  return lines.join("\n");
}
