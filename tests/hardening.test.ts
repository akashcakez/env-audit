import assert from "node:assert/strict";
import test from "node:test";
import { parseSchema } from "../packages/core/schema.js";
import { parseDotEnv } from "../packages/core/parser.js";
import { validateEnv } from "../packages/core/validator.js";
import { formatGitHubAnnotations, formatMarkdownSummary } from "../cli/reporters/github.js";

test("undeclared and unclassified invalid values do not leak into diagnostics", () => {
  const schema = parseSchema(JSON.stringify({variables: { CUSTOM: {type: "number"} }}));
  const env = parseDotEnv("CUSTOM=hidden_token_123\nOTHER=unclassified_secret_456");
  const report = validateEnv(env, schema, {strict: true});
  assert.equal(report.valid, false);
  for (const text of [JSON.stringify(report), formatGitHubAnnotations(report, ".env"), formatMarkdownSummary(report, ".env")]) {
    assert.doesNotMatch(text, /hidden_token_123|unclassified_secret_456/);
  }
});
test("malformed schemas fail before validation", () => {
  for (const schema of ['{}', '{"variables":{"X":{"type":"oops"}}}', '{"variables":{"X":{"type":"enum"}}}', '{"variables":{"X":{"type":"string","pattern":"["}}}']) {
    assert.throws(() => parseSchema(schema));
  }
});
test("prototype-named env variables are handled as normal keys", () => {
  const env = parseDotEnv("__proto__=example\nconstructor=sample");
  assert.deepEqual(Object.keys(env), ["__proto__", "constructor"]);
  assert.equal(env.__proto__.value, "example");
  assert.equal(Object.getPrototypeOf(env), null);
  const report = validateEnv({}, parseSchema('{"variables":{"constructor":{"type":"string"}}}'));
  assert.equal(report.valid, false);
});
test("annotations escape control characters and property separators", () => {
  const report = { valid: false, checkedCount: 1, issues: [{key:"X", code:"INVALID_TYPE" as const, severity:"error" as const, message:"first\n::warning::second%"}]};
  const annotation = formatGitHubAnnotations(report, "path,a:b");
  assert.equal(annotation.split("\n").length, 1);
  assert.match(annotation, /path%2Ca%3Ab/);
  assert.match(annotation, /first%0A::warning::second%25/);
});

import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

test("CLI returns documented exit codes and avoids printing secret content", () => {
  const dir = mkdtempSync(join(tmpdir(), "env-audit-test-"));
  try {
    const schema = join(dir, "schema.json");
    const env = join(dir, ".env");
    const cli = (args: string[]) => spawnSync(process.execPath, ["dist/cli/index.js", ...args], {encoding: "utf8"});
    writeFileSync(schema, JSON.stringify({variables: { PRIVATE: {type:"number", secret:true, default:"sensitive_default"} }}));
    writeFileSync(env, "PRIVATE=sensitive_value");
    for (const format of ["table", "json", "github"]) {
      const result = cli(["audit","--schema",schema,"--env",env,"--format",format]);
      assert.equal(result.status, 1);
      assert.doesNotMatch(result.stdout + result.stderr, /sensitive_value|sensitive_default/);
    }
    const docs = cli(["docs","--schema",schema]);
    assert.equal(docs.status, 0);
    assert.doesNotMatch(docs.stdout, /sensitive_default/);
    const badFormat = cli(["audit","--schema",schema,"--env",env,"--format","invalid"]);
    assert.equal(badFormat.status, 2);
    writeFileSync(schema, '{"variables":{"PRIVATE":{"type":"unknown"}}}');
    const badSchema = cli(["audit","--schema",schema,"--env",env]);
    assert.equal(badSchema.status, 2);
  } finally {
    rmSync(dir, {recursive:true, force:true});
  }
});
