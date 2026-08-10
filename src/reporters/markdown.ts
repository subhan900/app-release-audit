import type { AuditReport } from "../core/types.js";

function escapeCell(value: string): string {
  return value.replaceAll("|", "\\|").replaceAll("\n", " ");
}

export function renderMarkdown(report: AuditReport): string {
  const lines = [
    "# App Release Audit",
    "",
    `- **Target:** \`${report.target}\``,
    `- **Detected:** ${report.projectKinds.join(", ")}`,
    `- **Result:** ${report.summary.errors} errors, ${report.summary.warnings} warnings, ${report.summary.info} info`,
    `- **Suppressed:** ${report.summary.suppressed}`,
    ""
  ];

  if (report.findings.length === 0) {
    lines.push("No active release findings.", "");
  } else {
    lines.push("| Severity | Rule | Location | Finding |", "| --- | --- | --- | --- |");
    for (const finding of report.findings) {
      const location = finding.file ? `${finding.file}${finding.line ? `:${finding.line}` : ""}` : "-";
      lines.push(`| ${finding.severity} | \`${finding.ruleId}\` | \`${escapeCell(location)}\` | ${escapeCell(finding.message)} |`);
    }
    lines.push("", "## Remediation", "");
    for (const finding of report.findings) {
      lines.push(`- **${finding.title}** (\`${finding.fingerprint}\`): ${finding.help}`);
    }
    lines.push("");
  }

  lines.push(`_Scanned ${report.summary.filesScanned} files in ${report.summary.durationMs} ms with app-release-audit ${report.toolVersion}._`);
  return lines.join("\n");
}
