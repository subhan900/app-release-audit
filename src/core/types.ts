export type Severity = "info" | "warning" | "error";
export type ProjectKind = "flutter" | "vite" | "node" | "unknown";
export type OutputFormat = "pretty" | "json" | "markdown";

export interface Finding {
  ruleId: string;
  severity: Severity;
  title: string;
  message: string;
  help: string;
  fingerprint: string;
  file?: string;
  line?: number;
}

export interface FindingDraft extends Omit<Finding, "fingerprint"> {}

export interface InventoryFile {
  absolutePath: string;
  relativePath: string;
  size: number;
}

export interface IgnoreEntry {
  rule: string;
  path?: string;
  reason?: string;
  expires?: string;
}

export interface AuditConfig {
  failOn: Severity | "never";
  assetLimitBytes: number;
  exclude: string[];
  ignore: IgnoreEntry[];
}

export interface RuleContext {
  root: string;
  files: InventoryFile[];
  projectKinds: ProjectKind[];
  config: AuditConfig;
  readText(file: InventoryFile): Promise<string | undefined>;
}

export interface Rule {
  id: string;
  description: string;
  run(context: RuleContext): Promise<FindingDraft[]>;
}

export interface AuditSummary {
  errors: number;
  warnings: number;
  info: number;
  suppressed: number;
  filesScanned: number;
  durationMs: number;
}

export interface AuditReport {
  schemaVersion: 1;
  toolVersion: string;
  target: string;
  projectKinds: ProjectKind[];
  findings: Finding[];
  summary: AuditSummary;
}

export interface Baseline {
  schemaVersion: 1;
  generatedBy: string;
  fingerprints: string[];
}

export interface AuditOptions {
  cwd?: string;
  configPath?: string;
  baselinePath?: string;
  toolVersion?: string;
}
