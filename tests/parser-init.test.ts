import assert from "node:assert/strict";
import test from "node:test";
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parseDotEnv } from "../packages/core/parser.js";

test("quoted values preserve hashes, whitespace and inline escapes", () => {
  const env = parseDotEnv([
    'A="a # b" # comment',
    "B=' x # y ' # comment",
    'C="say \\"hello\\" and \\\\n"',
    "D=plain # comment",
    'E="" # comment',
  ].join("\n"));
  assert.equal(env.A.value, "a # b");
  assert.equal(env.B.value, " x # y ");
  assert.equal(env.C.value, 'say "hello" and \\n');
  assert.equal(env.D.value, "plain");
  assert.equal(env.E.value, "");
});

test("multiline quoted values maintain assignment line numbers", () => {
  const env = parseDotEnv('KEY="first\r\nsecond\r\n  third" # comment\r\nPORT=3000');
  assert.equal(env.KEY.value, "first\nsecond\n  third");
  assert.equal(env.KEY.line, 1);
  assert.equal(env.PORT.line, 4);
});

test("init refuses overwrites by default and does not overwrite its input", () => {
  const dir = mkdtempSync(join(tmpdir(), "env-audit-init-"));
  try {
    const source = join(dir, ".env.example");
    const output = join(dir, "schema.json");
    const original = "PORT=3000\nAPI_TOKEN=synthetic_value\n";
    writeFileSync(source, original);
    writeFileSync(output, "existing schema");
    const run = (...extra: string[]) => spawnSync(process.execPath,
      ["dist/cli/index.js", "init", "--env", source, "--out", output, ...extra], { encoding: "utf8" });
    assert.equal(run().status, 2);
    assert.equal(readFileSync(output, "utf8"), "existing schema");
    assert.equal(run("--force").status, 0);
    const schema = readFileSync(output, "utf8");
    assert.equal(JSON.parse(schema).variables.PORT.type, "port");
    assert.doesNotMatch(schema, /synthetic_value/);
    const same = spawnSync(process.execPath,
      ["dist/cli/index.js", "init", "--env", source, "--out", source, "--force"]);
    assert.equal(same.status, 2);
    assert.equal(readFileSync(source, "utf8"), original);
    rmSync(output);
    assert.equal(run().status, 0);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
