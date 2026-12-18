import fs from "node:fs";
import { parseDotEnv } from "../../packages/core/parser.js";
import { isLikelySecretKey } from "../../packages/core/redactor.js";
import { EnvSchema, EnvVarRule, EnvVarType } from "../../packages/core/schema.js";

function inferType(value: string, key: string): EnvVarType {
  if (/^(true|false)$/i.test(value)) return "boolean";
  if (/^\d+$/.test(value)) {
    const num = Number(value);
    if (/(?:^|_)PORT$/.test(key) && num >= 1 && num <= 65535) return "port";
    return "number";
  }
  try {
    const u = new URL(value);
    if (u.protocol) return "url";
  } catch {
    // ignore
  }
  return "string";
}

export function runInitCommand(envExamplePath: string, outSchemaPath: string): number {
  if (!fs.existsSync(envExamplePath)) {
    console.error(`Source env file not found: '${envExamplePath}'`);
    return 2;
  }

  const parsed = parseDotEnv(fs.readFileSync(envExamplePath, "utf8"));
  const variables: Record<string, EnvVarRule> = Object.create(null);

  for (const [key, entry] of Object.entries(parsed)) {
    const secret = isLikelySecretKey(key);
    variables[key] = {
      type: inferType(entry.value, key),
      required: true,
      ...(secret ? { secret: true } : {}),
      description: `Configuration for ${key}`,
    };
  }

  const schema: EnvSchema = {
    variables,
  };

  fs.writeFileSync(outSchemaPath, JSON.stringify(schema, null, 2) + "\n", "utf8");
  console.log(`Generated schema '${outSchemaPath}' with ${Object.keys(variables).length} variables.`);
  return 0;
}
