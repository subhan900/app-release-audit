import { basename, extname } from "node:path";
import type { FindingDraft, Rule } from "../core/types.js";
import { textFindings } from "./utils.js";

const sensitiveExactNames = new Set([
  ".env",
  ".env.production",
  ".env.staging",
  "service-account.json",
  "serviceaccountkey.json",
  "firebase-adminsdk.json"
]);
const sensitiveExtensions = new Set([".jks", ".keystore", ".p12", ".pfx", ".pem", ".key"]);

export const securityRules: Rule[] = [
  {
    id: "security/sensitive-file",
    description: "Finds credential-bearing files that should not enter release artifacts or source control.",
    async run(context): Promise<FindingDraft[]> {
      return context.files.flatMap((file) => {
        const name = basename(file.relativePath).toLowerCase();
        const isExample = /\.(example|sample|template)$/.test(name);
        const sensitive = !isExample && (sensitiveExactNames.has(name) || sensitiveExtensions.has(extname(name)));
        if (!sensitive) return [];
        return [{
          ruleId: "security/sensitive-file",
          severity: "error" as const,
          title: "Sensitive file is present",
          message: `${file.relativePath} can contain deployable credentials or environment secrets.`,
          help: "Remove the file from the repository and release artifact, rotate exposed credentials, and provide a redacted example file instead.",
          file: file.relativePath
        }];
      });
    }
  },
  {
    id: "security/local-endpoint",
    description: "Finds development-only hosts in release source and configuration.",
    async run(context): Promise<FindingDraft[]> {
      return textFindings(context, {
        ruleId: "security/local-endpoint",
        severity: "warning",
        title: "Development endpoint may reach production",
        pattern: /(?:localhost|127\.0\.0\.1|10\.0\.2\.2)(?::\d+)?/i,
        message: (match) => `Development host '${match[0]}' is embedded in release source or configuration.`,
        help: "Move environment-specific endpoints into validated release configuration and fail the production build when they are absent."
      });
    }
  },
  {
    id: "security/insecure-http",
    description: "Finds cleartext HTTP application endpoints.",
    async run(context): Promise<FindingDraft[]> {
      return textFindings(context, {
        ruleId: "security/insecure-http",
        severity: "warning",
        title: "Cleartext HTTP endpoint",
        pattern: /http:\/\/(?!schemas\.|www\.w3\.org|xml\.org)[A-Za-z0-9.-]+/i,
        message: (match) => `Cleartext endpoint '${match[0]}' can expose application traffic.`,
        help: "Use HTTPS in production or document and isolate the exceptional local-network requirement."
      });
    }
  }
];
