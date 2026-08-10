import { readFile } from "node:fs/promises";
import { isAbsolute, resolve } from "node:path";
import type { AuditConfig, Baseline, IgnoreEntry, Severity } from "./types.js";

export const DEFAULT_CONFIG: AuditConfig = {
  failOn: "error",
  assetLimitBytes: 1_500_000,
  exclude: [
    ".git/**",
    "node_modules/**",
    "dist/**",
    "build/**",
    "coverage/**",
    ".dart_tool/**",
    ".idea/**"
  ],
  ignore: []
};

const severities = new Set<Severity | "never">(["info", "warning", "error", "never"]);

function parseIgnore(value: unknown): IgnoreEntry[] {
  if (!Array.isArray(value)) return [];
  return value.map((entry, index) => {
    if (typeof entry === "string") return { rule: entry };
    if (!entry || typeof entry !== "object") {
      throw new Error(`ignore[${index}] must be a rule string or object`);
    }
    const candidate = entry as Record<string, unknown>;
    if (typeof candidate.rule !== "string" || candidate.rule.length === 0) {
      throw new Error(`ignore[${index}].rule must be a non-empty string`);
    }
    return {
      rule: candidate.rule,
      ...(typeof candidate.path === "string" ? { path: candidate.path } : {}),
      ...(typeof candidate.reason === "string" ? { reason: candidate.reason } : {}),
      ...(typeof candidate.expires === "string" ? { expires: candidate.expires } : {})
    };
  });
}

export async function loadConfig(root: string, configPath?: string): Promise<AuditConfig> {
  const path = configPath
    ? isAbsolute(configPath) ? configPath : resolve(root, configPath)
    : resolve(root, "release-audit.config.json");

  let raw: string;
  try {
    raw = await readFile(path, "utf8");
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (!configPath && code === "ENOENT") return DEFAULT_CONFIG;
    throw new Error(`Unable to read config at ${path}: ${(error as Error).message}`);
  }

  const value = JSON.parse(raw) as Record<string, unknown>;
  const failOn = value.failOn ?? DEFAULT_CONFIG.failOn;
  if (typeof failOn !== "string" || !severities.has(failOn as Severity | "never")) {
    throw new Error("failOn must be one of: info, warning, error, never");
  }

  const assetLimitBytes = value.assetLimitBytes ?? DEFAULT_CONFIG.assetLimitBytes;
  if (!Number.isInteger(assetLimitBytes) || Number(assetLimitBytes) < 1) {
    throw new Error("assetLimitBytes must be a positive integer");
  }

  const exclude = value.exclude ?? DEFAULT_CONFIG.exclude;
  if (!Array.isArray(exclude) || !exclude.every((item) => typeof item === "string")) {
    throw new Error("exclude must be an array of glob strings");
  }

  return {
    failOn: failOn as Severity | "never",
    assetLimitBytes: Number(assetLimitBytes),
    exclude,
    ignore: parseIgnore(value.ignore)
  };
}

export async function loadBaseline(path: string): Promise<Baseline> {
  const value = JSON.parse(await readFile(path, "utf8")) as Partial<Baseline>;
  if (value.schemaVersion !== 1 || !Array.isArray(value.fingerprints)) {
    throw new Error(`Invalid baseline file: ${path}`);
  }
  return {
    schemaVersion: 1,
    generatedBy: value.generatedBy ?? "unknown",
    fingerprints: value.fingerprints.filter((item): item is string => typeof item === "string")
  };
}
