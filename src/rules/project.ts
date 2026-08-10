import type { FindingDraft, Rule } from "../core/types.js";
import { firstFile } from "./utils.js";

function missingFileRule(
  id: string,
  title: string,
  candidates: string[],
  message: string,
  help: string,
  severity: "info" | "warning" = "warning"
): Rule {
  return {
    id,
    description: message,
    async run(context): Promise<FindingDraft[]> {
      return firstFile(context, candidates) ? [] : [{ ruleId: id, severity, title, message, help }];
    }
  };
}

export const projectRules: Rule[] = [
  missingFileRule(
    "project/readme",
    "README is missing",
    ["README.md", "README.MD", "readme.md"],
    "The repository has no root README.",
    "Add a concise overview, installation instructions, usage examples, compatibility notes, and verification commands."
  ),
  missingFileRule(
    "project/license",
    "License is missing",
    ["LICENSE", "LICENSE.md", "COPYING"],
    "No root license file was found.",
    "Add a license before inviting external use or contributions."
  ),
  missingFileRule(
    "project/ci",
    "Continuous integration is missing",
    [".github/workflows/ci.yml", ".github/workflows/ci.yaml"],
    "No standard GitHub Actions CI workflow was found.",
    "Run type checking, tests, and packaging on every pull request.",
    "info"
  ),
  missingFileRule(
    "project/security-policy",
    "Security policy is missing",
    ["SECURITY.md", ".github/SECURITY.md"],
    "No security reporting policy was found.",
    "Document supported versions and provide a private vulnerability-reporting route.",
    "info"
  ),
  {
    id: "project/version",
    description: "Validates package and Flutter release versions.",
    async run(context): Promise<FindingDraft[]> {
      const findings: FindingDraft[] = [];
      const packageFile = firstFile(context, ["package.json"]);
      if (packageFile) {
        const text = await context.readText(packageFile);
        try {
          const packageJson = JSON.parse(text ?? "{}") as { version?: unknown };
          if (typeof packageJson.version !== "string" || !/^\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.-]+)?$/.test(packageJson.version)) {
            findings.push({
              ruleId: "project/version",
              severity: "warning",
              title: "Invalid package version",
              message: "package.json does not contain a valid semantic version.",
              help: "Use a release version such as 1.4.0 or 1.4.0-beta.1.",
              file: packageFile.relativePath
            });
          }
        } catch {
          findings.push({
            ruleId: "project/version",
            severity: "error",
            title: "Invalid package manifest",
            message: "package.json could not be parsed as JSON.",
            help: "Fix the JSON syntax before building or publishing.",
            file: packageFile.relativePath
          });
        }
      }

      const pubspec = firstFile(context, ["pubspec.yaml"]);
      if (pubspec) {
        const text = await context.readText(pubspec);
        const version = /^version:\s*([^\s#]+)/m.exec(text ?? "")?.[1];
        if (!version || !/^\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.-]+)?$/.test(version)) {
          findings.push({
            ruleId: "project/version",
            severity: "warning",
            title: "Flutter release version is missing",
            message: "pubspec.yaml has no release-ready version field.",
            help: "Set a semantic app version and build number, for example 1.4.0+27.",
            file: pubspec.relativePath
          });
        }
      }
      return findings;
    }
  }
];
