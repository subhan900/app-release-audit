import assert from "node:assert/strict";
import test from "node:test";
import { parseArgs } from "../src/cli.js";

test("CLI parses target, report, baseline, and threshold options", () => {
  assert.deepEqual(
    parseArgs(["mobile", "--format", "json", "--baseline", "known.json", "--fail-on", "warning"]),
    {
      target: "mobile",
      format: "json",
      baseline: "known.json",
      failOn: "warning",
      strict: false,
      help: false,
      version: false
    }
  );
});

test("CLI rejects unknown formats", () => {
  assert.throws(() => parseArgs(["--format", "xml"]), /Unknown format/);
});
