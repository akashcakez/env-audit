import { runAuditCommand } from "../cli/commands/audit.js";

const schemaPath = process.env.INPUT_SCHEMA_PATH || "env.schema.json";
const envPath = process.env.INPUT_ENV_FILE || ".env.example";
const strict = process.env.INPUT_STRICT === "true";

const code = runAuditCommand({
  schemaPath,
  envPath,
  strict,
  format: "github",
});

process.exit(code);
