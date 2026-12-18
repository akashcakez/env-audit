import fs from "node:fs";
import { isLikelySecretKey } from "../../packages/core/redactor.js";
import { parseSchema, EnvSchema } from "../../packages/core/schema.js";

export function runDocsCommand(schemaPath: string): number {
  if (!fs.existsSync(schemaPath)) {
    console.error(`Schema file not found: '${schemaPath}'`);
    return 2;
  }

  let schema: EnvSchema;
  try {
    schema = parseSchema(fs.readFileSync(schemaPath, "utf8"));
  } catch {
    console.error("Config error: Invalid JSON or schema rules.");
    return 2;
  }
  const lines: string[] = [
    "## Environment Variables",
    "",
    "| Variable | Type | Required | Secret | Default | Description |",
    "| :--- | :--- | :--- | :--- | :--- | :--- |",
  ];

  for (const [key, rule] of Object.entries(schema.variables)) {
    const req = rule.required !== false ? "Yes" : "No";
    const sec = isLikelySecretKey(key, rule.secret) ? "Yes" : "No";
    const def = rule.default !== undefined ? "Configured (omitted)" : "-";
    const desc = (rule.description ?? "").replace(/[\r\n]/g, " ").replace(/\|/g, "&#124;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
    lines.push(`| \`${key}\` | \`${rule.type}\` | ${req} | ${sec} | ${def} | ${desc} |`);
  }

  console.log(lines.join("\n"));
  return 0;
}
