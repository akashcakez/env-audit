import assert from "node:assert/strict";
import test from "node:test";
import { extractCodeEnvReferences, parseDotEnv } from "../packages/core/parser.js";
import { redactValue } from "../packages/core/redactor.js";
import { EnvSchema } from "../packages/core/schema.js";
import { validateEnv } from "../packages/core/validator.js";

const sampleSchema: EnvSchema = {
  variables: {
    PORT: { type: "port", required: true },
    DATABASE_URL: { type: "url", required: true, secret: true },
    FEATURE_FLAG: { type: "boolean", required: false, default: "false" },
    NODE_ENV: {
      type: "enum",
      values: ["development", "production"],
      required: true,
    },
    ALLOWED_CIDR: { type: "cidr", required: false },
  },
};

test("validates compliant .env input cleanly", () => {
  const env = parseDotEnv(`
    PORT=8080
    DATABASE_URL="postgres://admin:supersecretpassword@db.internal:5432/prod"
    NODE_ENV=production
    ALLOWED_CIDR=192.168.1.0/24
  `);

  const result = validateEnv(env, sampleSchema, { strict: true });
  assert.equal(result.valid, true);
  assert.equal(result.issues.length, 0);
});

test("redacts secret values when validation fails", () => {
  const rawSecret = "not-a-valid-url-but-contains-secret-token-9999";
  const env = parseDotEnv(`
    PORT=8080
    DATABASE_URL=${rawSecret}
    NODE_ENV=production
  `);

  const result = validateEnv(env, sampleSchema);
  assert.equal(result.valid, false);
  const dbIssue = result.issues.find((i) => i.key === "DATABASE_URL");
  assert.ok(dbIssue);
  assert.ok(dbIssue.redactedValue);
  assert.equal(dbIssue.redactedValue.includes("secret-token-9999"), false);
  assert.ok(dbIssue.redactedValue.includes("REDACTED"));
});

test("flags undeclared variables as error in strict mode", () => {
  const env = parseDotEnv(`
    PORT=3000
    DATABASE_URL=https://db.example.com
    NODE_ENV=development
    LEGACY_UNUSED_KEY=abc
  `);

  const nonStrict = validateEnv(env, sampleSchema, { strict: false });
  assert.equal(nonStrict.valid, true);
  assert.equal(nonStrict.issues[0]?.severity, "warning");

  const strict = validateEnv(env, sampleSchema, { strict: true });
  assert.equal(strict.valid, false);
  assert.equal(strict.issues[0]?.severity, "error");
});

test("extracts code references across JS and Python", () => {
  const refs = extractCodeEnvReferences(`
    const port = process.env.PORT;
    const key = process.env["STRIPE_API_KEY"];
    db = os.getenv('DATABASE_URL')
  `);
  assert.deepEqual([...refs].sort(), ["DATABASE_URL", "PORT", "STRIPE_API_KEY"]);
});

test("redactValue masks short and long secrets safely", () => {
  assert.equal(redactValue("API_SECRET", "12345"), "[REDACTED]");
  assert.equal(redactValue("JWT_SECRET", "abcdefghijklmnop"), "[REDACTED]");
  assert.equal(redactValue("PORT", "3000"), "[VALUE OMITTED]");
});
