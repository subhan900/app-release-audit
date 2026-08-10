import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { audit, shouldFail } from "./core/audit.js";
import { loadConfig } from "./core/config.js";
import type { Baseline, OutputFormat, Severity } from "./core/types.js";
import { renderReport } from "./reporters/index.js";

interface CliOptions {
  target: string;
  format: OutputFormat;
  output?: string;
  config?: string;
  baseline?: string;
  writeBaseline?: string;
  failOn?: Severity | "never";
  strict: boolean;
  help: boolean;
  version: boolean;
}

const helpText = `App Release Audit

Usage:
  app-release-audit [path] [options]

Options:
  --format <pretty|json|markdown>  Report format (default: pretty)
  --output <file>                 Write the report to a file
  --config <file>                 Use a specific policy file
  --baseline <file>               Suppress known finding fingerprints
  --write-baseline <file>         Write current fingerprints as a baseline
  --fail-on <info|warning|error|never>
                                  Override the policy failure threshold
  --strict                        Equivalent to --fail-on warning
  --help                          Show this help
  --version                       Show the installed version

Exit codes:
  0  Audit completed without findings at or above the threshold
  1  Audit found a release-blocking finding
  2  Invalid options, configuration, or unreadable target
`;

function valueAfter(args: string[], index: number, option: string): string {
  const value = args[index + 1];
  if (!value || value.startsWith("--")) throw new Error(`${option} requires a value`);
  return value;
}

export function parseArgs(args: string[]): CliOptions {
  const options: CliOptions = { target: ".", format: "pretty", strict: false, help: false, version: false };
  let targetSet = false;
  for (let index = 0; index < args.length; index += 1) {
    const argument = args[index] ?? "";
    if (!argument.startsWith("-")) {
      if (targetSet) throw new Error(`Unexpected positional argument: ${argument}`);
      options.target = argument;
      targetSet = true;
      continue;
    }
    if (argument === "--help" || argument === "-h") options.help = true;
    else if (argument === "--version" || argument === "-v") options.version = true;
    else if (argument === "--strict") options.strict = true;
    else if (argument === "--format") {
      const value = valueAfter(args, index, argument);
      if (!new Set(["pretty", "json", "markdown"]).has(value)) throw new Error(`Unknown format: ${value}`);
      options.format = value as OutputFormat;
      index += 1;
    } else if (argument === "--output") {
      options.output = valueAfter(args, index, argument);
      index += 1;
    } else if (argument === "--config") {
      options.config = valueAfter(args, index, argument);
      index += 1;
    } else if (argument === "--baseline") {
      options.baseline = valueAfter(args, index, argument);
      index += 1;
    } else if (argument === "--write-baseline") {
      options.writeBaseline = valueAfter(args, index, argument);
      index += 1;
    } else if (argument === "--fail-on") {
      const value = valueAfter(args, index, argument);
      if (!new Set(["info", "warning", "error", "never"]).has(value)) throw new Error(`Unknown failure threshold: ${value}`);
      options.failOn = value as Severity | "never";
      index += 1;
    } else {
      throw new Error(`Unknown option: ${argument}`);
    }
  }
  return options;
}

async function packageVersion(): Promise<string> {
  const packagePath = fileURLToPath(new URL("../../package.json", import.meta.url));
  const value = JSON.parse(await readFile(packagePath, "utf8")) as { version: string };
  return value.version;
}

export async function runCli(args: string[]): Promise<number> {
  try {
    const options = parseArgs(args);
    const version = await packageVersion();
    if (options.help) {
      process.stdout.write(helpText);
      return 0;
    }
    if (options.version) {
      process.stdout.write(`${version}\n`);
      return 0;
    }

    const report = await audit(options.target, {
      ...(options.config ? { configPath: options.config } : {}),
      ...(options.baseline ? { baselinePath: options.baseline } : {}),
      toolVersion: version
    });
    const rendered = renderReport(report, options.format);
    if (options.output) await writeFile(resolve(options.output), rendered, "utf8");
    else process.stdout.write(rendered);

    if (options.writeBaseline) {
      const baseline: Baseline = {
        schemaVersion: 1,
        generatedBy: `app-release-audit ${version}`,
        fingerprints: report.findings.map((finding) => finding.fingerprint).sort()
      };
      await writeFile(resolve(options.writeBaseline), `${JSON.stringify(baseline, null, 2)}\n`, "utf8");
    }

    const root = resolve(options.target);
    const config = await loadConfig(root, options.config);
    const threshold = options.strict ? "warning" : options.failOn ?? config.failOn;
    return shouldFail(report, threshold) ? 1 : 0;
  } catch (error) {
    process.stderr.write(`app-release-audit: ${(error as Error).message}\n`);
    return 2;
  }
}
