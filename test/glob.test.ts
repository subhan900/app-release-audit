import assert from "node:assert/strict";
import test from "node:test";
import { matchesGlob } from "../src/core/glob.js";

test("glob matching handles recursive and single-segment wildcards", () => {
  assert.equal(matchesGlob("node_modules/pkg/index.js", "node_modules/**"), true);
  assert.equal(matchesGlob("lib/dev/config.dart", "lib/**/config.*"), true);
  assert.equal(matchesGlob("lib/config.dart", "lib/*"), true);
  assert.equal(matchesGlob("lib/nested/config.dart", "lib/*"), false);
});
