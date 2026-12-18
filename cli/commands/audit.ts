import fs from "node:fs";
import { parseDotEnv } from "../../packages/core/parser.js";
import { parseSchema, EnvSchema } from "../../packages/core/schema.js";
import { validateEnv } from "../../packages/core/validator.js";
import {
  formatGitHubAnnotations,
  formatMarkdownSummary,
} from "../reporters/github.js";

export interface AuditCommandOptions {
  schemaPath: string;
  envPath: string;
  strict?: boolean;
  format?: "table" | "json" | "github";
}

export function runAuditCommand(opts: AuditCommandOptions): number {
  if (!fs.existsSync(opts.schemaPath)) {
    console.error(`Config error: Schema file not found at '${opts.schemaPath}'`);
    return 2;
  }
  if (!fs.existsSync(opts.envPath)) {
    console.error(`Config error: Env file not found at '${opts.envPath}'`);
    return 2;
  }

  let schema: EnvSchema;
  try {
    schema = parseSchema(fs.readFileSync(opts.schemaPath, "utf8"));
  } catch {
    console.error("Config error: Invalid JSON or schema rules.");
    return 2;
  }

  let rawEnv: string;
  try {
    rawEnv = fs.readFileSync(opts.envPath, "utf8");
  } catch {
    console.error("Config error: Unable to read the environment file.");
    return 2;
  }
  const parsedEnv = parseDotEnv(rawEnv);
  const result = validateEnv(parsedEnv, schema, { strict: opts.strict });

  if (opts.format === "json") {
    console.log(JSON.stringify(result, null, 2));
  } else if (opts.format === "github") {
    const annotations = formatGitHubAnnotations(result, opts.envPath);
    if (annotations) console.log(annotations);
    if (process.env.GITHUB_STEP_SUMMARY) {
      fs.appendFileSync(
        process.env.GITHUB_STEP_SUMMARY,
        formatMarkdownSummary(result, opts.envPath) + "\n"
      );
    }
  } else {
    if (result.issues.length === 0) {
      console.log(
        `[PASS] Checked ${result.checkedCount} variables against '${opts.envPath}' — 0 issues.`
      );
    } else {
      for (const issue of result.issues) {
        const tag = issue.severity === "error" ? "ERROR" : "WARN ";
        const loc = issue.line ? `:${issue.line}` : "";
        const val = issue.redactedValue ? ` [value=${issue.redactedValue}]` : "";
        console.log(`[${tag}] ${opts.envPath}${loc} ${issue.key} (${issue.code}): ${issue.message}${val}`);
      }
      console.log(
        `\nAudit ${result.valid ? "passed with warnings" : "failed"}: ${result.issues.length} issue(s) detected.`
      );
    }
  }

  return result.valid ? 0 : 1;
}
