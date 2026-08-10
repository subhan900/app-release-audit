import type { FindingDraft, Rule } from "../core/types.js";
import { textFindings } from "./utils.js";

export const flutterRules: Rule[] = [
  {
    id: "flutter/placeholder-identifier",
    description: "Finds placeholder Android and iOS application identifiers.",
    async run(context): Promise<FindingDraft[]> {
      if (!context.projectKinds.includes("flutter")) return [];
      return textFindings(context, {
        ruleId: "flutter/placeholder-identifier",
        severity: "error",
        title: "Placeholder application identifier",
        pattern: /(?:com\.example|org\.example)(?:\.[A-Za-z0-9_.-]+)?/i,
        message: (match) => `Placeholder identifier '${match[0]}' is not suitable for store submission.`,
        help: "Set a stable reverse-domain identifier that your organization controls.",
        fileFilter: (file) => /(?:build\.gradle(?:\.kts)?|project\.pbxproj|Info\.plist)$/.test(file.relativePath)
      });
    }
  },
  {
    id: "flutter/android-debuggable-release",
    description: "Detects an explicitly debuggable Android release build.",
    async run(context): Promise<FindingDraft[]> {
      if (!context.projectKinds.includes("flutter")) return [];
      return textFindings(context, {
        ruleId: "flutter/android-debuggable-release",
        severity: "error",
        title: "Android release build is debuggable",
        pattern: /release\s*\{[\s\S]{0,1600}?debuggable\s*(?:=\s*)?true/i,
        message: () => "The Android release build type explicitly enables debugging.",
        help: "Disable debugging for release builds and verify the signed artifact before distribution.",
        fileFilter: (file) => /android\/app\/build\.gradle(?:\.kts)?$/.test(file.relativePath)
      });
    }
  },
  {
    id: "flutter/android-cleartext-traffic",
    description: "Detects Android cleartext traffic enabled globally.",
    async run(context): Promise<FindingDraft[]> {
      if (!context.projectKinds.includes("flutter")) return [];
      return textFindings(context, {
        ruleId: "flutter/android-cleartext-traffic",
        severity: "warning",
        title: "Android cleartext traffic is enabled",
        pattern: /usesCleartextTraffic\s*=\s*["']true["']/i,
        message: () => "The Android manifest permits cleartext network traffic for the application.",
        help: "Remove the global exception or use a narrowly scoped network security configuration.",
        fileFilter: (file) => /AndroidManifest\.xml$/.test(file.relativePath)
      });
    }
  },
  {
    id: "flutter/ios-arbitrary-loads",
    description: "Detects App Transport Security being disabled globally.",
    async run(context): Promise<FindingDraft[]> {
      if (!context.projectKinds.includes("flutter")) return [];
      return textFindings(context, {
        ruleId: "flutter/ios-arbitrary-loads",
        severity: "error",
        title: "iOS App Transport Security is disabled",
        pattern: /<key>NSAllowsArbitraryLoads<\/key>\s*<true\s*\/>/i,
        message: () => "Info.plist globally allows arbitrary network loads.",
        help: "Remove the global exception or define the smallest domain-specific ATS exception possible.",
        fileFilter: (file) => /Info\.plist$/.test(file.relativePath)
      });
    }
  }
];
