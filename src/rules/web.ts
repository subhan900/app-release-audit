import { basename } from "node:path";
import type { FindingDraft, Rule } from "../core/types.js";
import { firstFile, textFindings } from "./utils.js";

export const webRules: Rule[] = [
  {
    id: "web/public-secret-name",
    description: "Finds secret-like variable names exposed through client-side environment prefixes.",
    async run(context): Promise<FindingDraft[]> {
      if (!context.projectKinds.includes("node")) return [];
      return textFindings(context, {
        ruleId: "web/public-secret-name",
        severity: "error",
        title: "Secret-like variable is exposed to client code",
        pattern: /\b(?:VITE|REACT_APP|NEXT_PUBLIC)_[A-Z0-9_]*(?:SECRET|PRIVATE|PASSWORD|TOKEN)[A-Z0-9_]*\b/,
        message: (match) => `'${match[0]}' uses a public client prefix but is named like a secret.`,
        help: "Keep secrets server-side. Public build variables are embedded in downloadable client assets."
      });
    }
  },
  {
    id: "web/missing-lockfile",
    description: "Requires deterministic dependency resolution for Node projects.",
    async run(context): Promise<FindingDraft[]> {
      if (!context.projectKinds.includes("node")) return [];
      const lockfiles = new Set(["package-lock.json", "pnpm-lock.yaml", "yarn.lock", "bun.lock", "bun.lockb"]);
      return context.files.some((file) => lockfiles.has(basename(file.relativePath))) ? [] : [{
        ruleId: "web/missing-lockfile",
        severity: "warning",
        title: "Dependency lockfile is missing",
        message: "The Node project has no recognized dependency lockfile.",
        help: "Commit the lockfile produced by your package manager and use its frozen or clean-install mode in CI."
      }];
    }
  },
  {
    id: "web/missing-build-script",
    description: "Checks that application packages expose a deterministic build command.",
    async run(context): Promise<FindingDraft[]> {
      if (!context.projectKinds.includes("node")) return [];
      const packageFile = firstFile(context, ["package.json"]);
      if (!packageFile) return [];
      try {
        const value = JSON.parse((await context.readText(packageFile)) ?? "{}") as { scripts?: Record<string, unknown> };
        return typeof value.scripts?.build === "string" ? [] : [{
          ruleId: "web/missing-build-script",
          severity: "warning",
          title: "Build script is missing",
          message: "package.json does not expose a build script.",
          help: "Add a deterministic build command so local verification and CI use the same release path.",
          file: packageFile.relativePath
        }];
      } catch {
        return [];
      }
    }
  }
];
