export { audit, shouldFail } from "./core/audit.js";
export { DEFAULT_CONFIG, loadBaseline, loadConfig } from "./core/config.js";
export { renderReport } from "./reporters/index.js";
export type {
  AuditConfig,
  AuditOptions,
  AuditReport,
  Baseline,
  Finding,
  IgnoreEntry,
  OutputFormat,
  ProjectKind,
  Severity
} from "./core/types.js";
