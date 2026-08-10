import { extname } from "node:path";
import type { FindingDraft, Rule } from "../core/types.js";

const assetExtensions = new Set([".png", ".jpg", ".jpeg", ".webp", ".gif", ".svg", ".mp3", ".m4a", ".wav", ".mp4", ".mov"]);

export const assetRules: Rule[] = [{
  id: "assets/oversized",
  description: "Finds individual bundled assets above the configured size budget.",
  async run(context): Promise<FindingDraft[]> {
    return context.files.flatMap((file) => {
      if (!assetExtensions.has(extname(file.relativePath).toLowerCase()) || file.size <= context.config.assetLimitBytes) {
        return [];
      }
      return [{
        ruleId: "assets/oversized",
        severity: "warning" as const,
        title: "Asset exceeds the release budget",
        message: `${file.relativePath} is ${(file.size / 1_000_000).toFixed(2)} MB; the configured limit is ${(context.config.assetLimitBytes / 1_000_000).toFixed(2)} MB.`,
        help: "Compress, resize, stream, or download the asset on demand instead of bundling it unchanged.",
        file: file.relativePath
      }];
    });
  }
}];
