import { createHash } from "node:crypto";
import type { Finding, FindingDraft } from "./types.js";

export function withFingerprint(finding: FindingDraft): Finding {
  const identity = [finding.ruleId, finding.file ?? "", finding.line ?? "", finding.message].join("\0");
  return {
    ...finding,
    fingerprint: createHash("sha256").update(identity).digest("hex").slice(0, 20)
  };
}
