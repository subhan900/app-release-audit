import { basename } from "node:path";
import type { FindingDraft, InventoryFile, Rule } from "../core/types.js";
import { isSourceOrConfig, lineOf } from "./utils.js";

const envExampleName = /^\.env(?:\.[A-Za-z0-9_-]+)?\.(?:example|sample|template)$/i;
const envKeyLine = /^\s*(?:export\s+)?([A-Z][A-Z0-9_]*)\s*=/gm;
const referencePatterns = [
  /\bimport\.meta\.env\.([A-Z][A-Z0-9_]*)/g,
  /\bprocess\.env\.([A-Z][A-Z0-9_]*)/g,
  /\bprocess\.env\[\s*["']([A-Z][A-Z0-9_]*)["']\s*\]/g,
  /\bString\.fromEnvironment\(\s*["']([A-Z][A-Z0-9_]*)["']/g,
  /\b(?:dotenv\.)?env\.get\(\s*["']([A-Z][A-Z0-9_]*)["']/g,
  /\b(?:dotenv\.)?env\[\s*["']([A-Z][A-Z0-9_]*)["']\s*\]/g
];

interface KeyOccurrence {
  key: string;
  line: number;
}

function parseEnvKeys(text: string): KeyOccurrence[] {
  const keys: KeyOccurrence[] = [];
  const expression = new RegExp(envKeyLine.source, envKeyLine.flags);
  let match: RegExpExecArray | null;
  while ((match = expression.exec(text)) !== null) {
    if (match[1]) keys.push({ key: match[1], line: lineOf(text, match.index) });
  }
  return keys;
}

function referencedKeys(text: string): KeyOccurrence[] {
  const references: KeyOccurrence[] = [];
  for (const pattern of referencePatterns) {
    const expression = new RegExp(pattern.source, pattern.flags);
    let match: RegExpExecArray | null;
    while ((match = expression.exec(text)) !== null) {
      if (match[1]) references.push({ key: match[1], line: lineOf(text, match.index) });
    }
  }
  return references;
}

function isEnvironmentExample(file: InventoryFile): boolean {
  return envExampleName.test(basename(file.relativePath));
}

function isReferenceSource(file: InventoryFile): boolean {
  const name = basename(file.relativePath).toLowerCase();
  return isSourceOrConfig(file) && !name.startsWith(".env");
}

export const environmentRules: Rule[] = [
  {
    id: "config/env-contract",
    description: "Checks that referenced environment variables are documented in an example contract and that example keys are not duplicated.",
    async run(context): Promise<FindingDraft[]> {
      if (!context.projectKinds.some((kind) => kind === "node" || kind === "flutter")) return [];

      const examples = context.files.filter(isEnvironmentExample);
      const exampleKeys = new Set<string>();
      const findings: FindingDraft[] = [];

      for (const example of examples) {
        const text = await context.readText(example);
        if (text === undefined) continue;
        const fileKeys = new Set<string>();
        for (const occurrence of parseEnvKeys(text)) {
          if (fileKeys.has(occurrence.key)) {
            findings.push({
              ruleId: "config/env-contract",
              severity: "warning",
              title: "Environment example key is duplicated",
              message: `'${occurrence.key}' is declared more than once in ${example.relativePath}.`,
              help: "Keep each environment key in the example contract exactly once so generated configuration stays deterministic.",
              file: example.relativePath,
              line: occurrence.line
            });
          }
          fileKeys.add(occurrence.key);
          exampleKeys.add(occurrence.key);
        }
      }

      const references = new Map<string, { file: InventoryFile; occurrence: KeyOccurrence }>();
      for (const file of context.files.filter(isReferenceSource)) {
        const text = await context.readText(file);
        if (text === undefined) continue;
        for (const occurrence of referencedKeys(text)) {
          const identity = `${file.relativePath}:${occurrence.key}`;
          if (!references.has(identity)) references.set(identity, { file, occurrence });
        }
      }

      if (references.size === 0) return findings;
      if (examples.length === 0) {
        const first = references.values().next().value as { file: InventoryFile; occurrence: KeyOccurrence };
        return [{
          ruleId: "config/env-contract",
          severity: "warning",
          title: "Environment example contract is missing",
          message: "The project references environment variables but has no .env.example, .env.sample, or .env.template file.",
          help: "Commit a redacted example contract containing the required variable names without real credentials.",
          file: first.file.relativePath,
          line: first.occurrence.line
        }, ...findings];
      }

      for (const { file, occurrence } of references.values()) {
        if (exampleKeys.has(occurrence.key)) continue;
        findings.push({
          ruleId: "config/env-contract",
          severity: "warning",
          title: "Referenced environment key is undocumented",
          message: `'${occurrence.key}' is referenced in ${file.relativePath} but is absent from the environment example contract.`,
          help: "Add the key to a redacted .env.example file or remove the stale reference before release.",
          file: file.relativePath,
          line: occurrence.line
        });
      }

      return findings;
    }
  }
];
