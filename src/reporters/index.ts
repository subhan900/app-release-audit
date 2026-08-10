import type { AuditReport, OutputFormat } from "../core/types.js";
import { renderMarkdown } from "./markdown.js";
import { renderPretty } from "./pretty.js";

export function renderReport(report: AuditReport, format: OutputFormat): string {
  if (format === "json") return `${JSON.stringify(report, null, 2)}\n`;
  if (format === "markdown") return `${renderMarkdown(report)}\n`;
  return `${renderPretty(report)}\n`;
}
