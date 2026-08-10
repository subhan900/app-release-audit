import { extname } from "node:path";
import type { FindingDraft, InventoryFile, RuleContext, Severity } from "../core/types.js";

const sourceExtensions = new Set([
  ".dart", ".js", ".jsx", ".ts", ".tsx", ".mjs", ".cjs", ".json", ".yaml", ".yml", ".gradle", ".kts"
]);

export function isSourceOrConfig(file: InventoryFile): boolean {
  if (file.size > 750_000) return false;
  const path = file.relativePath.toLowerCase();
  if (/^(test|tests|docs|example|examples)\//.test(path)) return false;
  if (path.includes("/generated")) return false;
  if (path.endsWith(".env") || path.includes(".env.")) return true;
  return sourceExtensions.has(extname(path));
}

export function lineOf(text: string, offset: number): number {
  return text.slice(0, Math.max(0, offset)).split("\n").length;
}

export async function textFindings(
  context: RuleContext,
  options: {
    ruleId: string;
    severity: Severity;
    title: string;
    help: string;
    pattern: RegExp;
    message(match: RegExpExecArray): string;
    fileFilter?: (file: InventoryFile) => boolean;
  }
): Promise<FindingDraft[]> {
  const findings: FindingDraft[] = [];
  for (const file of context.files) {
    if (!(options.fileFilter ?? isSourceOrConfig)(file)) continue;
    const text = await context.readText(file);
    if (text === undefined) continue;
    const flags = options.pattern.flags.includes("g") ? options.pattern.flags : `${options.pattern.flags}g`;
    const expression = new RegExp(options.pattern.source, flags);
    const match = expression.exec(text);
    if (!match) continue;
    findings.push({
      ruleId: options.ruleId,
      severity: options.severity,
      title: options.title,
      message: options.message(match),
      help: options.help,
      file: file.relativePath,
      line: lineOf(text, match.index)
    });
  }
  return findings;
}

export function firstFile(context: RuleContext, candidates: string[]): InventoryFile | undefined {
  return context.files.find((file) => candidates.includes(file.relativePath));
}
