import fs from "node:fs";
import { resolve } from "node:path";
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

export function runInitCommand(envExamplePath: string, outSchemaPath: string, force = false): number {
  if (!fs.existsSync(envExamplePath)) {
    console.error(`Source env file not found: '${envExamplePath}'`);
    return 2;
  }

  let content: string;
  try {
    const source = fs.statSync(envExamplePath);
    const output = fs.existsSync(outSchemaPath) ? fs.statSync(outSchemaPath) : undefined;
    if (resolve(envExamplePath) === resolve(outSchemaPath) ||
        (output && source.dev === output.dev && source.ino === output.ino)) {
      console.error("Source and output must be different files.");
      return 2;
    }
    content = fs.readFileSync(envExamplePath, "utf8");
  } catch {
    console.error("Could not read source or inspect output file.");
    return 2;
  }
  const parsed = parseDotEnv(content);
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

  try {
    fs.writeFileSync(outSchemaPath, JSON.stringify(schema, null, 2) + "\n", {
      encoding: "utf8", flag: force ? "w" : "wx",
    });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "EEXIST") {
      console.error("Output schema already exists. Use --force to overwrite it.");
    } else {
      console.error("Could not write output schema.");
    }
    return 2;
  }
  console.log(`Generated schema '${outSchemaPath}' with ${Object.keys(variables).length} variables.`);
  return 0;
}
