#!/usr/bin/env node
import { runAuditCommand } from "./commands/audit.js";
import { runDiffCommand } from "./commands/diff.js";
import { runDocsCommand } from "./commands/docs.js";
import { runInitCommand } from "./commands/init.js";

function getFlagValue(args: string[], flag: string, fallback: string): string {
  const idx = args.indexOf(flag);
  if (idx !== -1 && idx + 1 < args.length) {
    return args[idx + 1];
  }
  return fallback;
}

function printHelp(): void {
  console.log(`env-audit — Schema validation & secret-safe drift detection for .env files

Usage:
  env-audit audit [--schema env.schema.json] [--env .env] [--strict] [--format table|json|github]
  env-audit init  [--env .env.example] [--out env.schema.json] [--force]
  env-audit diff  <left.env> <right.env>
  env-audit docs  [--schema env.schema.json]
`);
}

function main(): void {
  const args = process.argv.slice(2);
  const command = args[0];

  if (!command || command === "--help" || command === "-h") {
    printHelp();
    process.exit(0);
  }

  let exitCode = 0;

  switch (command) {
    case "audit": {
      const schemaPath = getFlagValue(args, "--schema", "env.schema.json");
      const envPath = getFlagValue(args, "--env", ".env");
      const strict = args.includes("--strict");
      const format = getFlagValue(args, "--format", "table") as
        | "table"
        | "json"
        | "github";
      if (!["table", "json", "github"].includes(format)) {
        console.error("Invalid output format. Use table, json, or github.");
        exitCode = 2;
      } else {
        exitCode = runAuditCommand({ schemaPath, envPath, strict, format });
      }
      break;
    }
    case "init": {
      const envPath = getFlagValue(args, "--env", ".env.example");
      const outPath = getFlagValue(args, "--out", "env.schema.json");
      exitCode = runInitCommand(envPath, outPath, args.includes("--force"));
      break;
    }
    case "diff": {
      const left = args[1];
      const right = args[2];
      if (!left || !right) {
        console.error("Usage: env-audit diff <left.env> <right.env>");
        exitCode = 2;
      } else {
        exitCode = runDiffCommand(left, right);
      }
      break;
    }
    case "docs": {
      const schemaPath = getFlagValue(args, "--schema", "env.schema.json");
      exitCode = runDocsCommand(schemaPath);
      break;
    }
    default:
      console.error(`Unknown command: '${command}'`);
      printHelp();
      exitCode = 2;
  }

  process.exit(exitCode);
}

main();
