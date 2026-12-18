export type EnvVarType =
  | "string"
  | "number"
  | "boolean"
  | "url"
  | "port"
  | "email"
  | "json"
  | "enum"
  | "cidr";

export interface EnvVarRule {
  type: EnvVarType;
  required?: boolean;
  secret?: boolean;
  default?: string;
  description?: string;
  pattern?: string;
  values?: string[];
}

export interface EnvSchema {
  $schema?: string;
  variables: Record<string, EnvVarRule>;
}

export type IssueSeverity = "error" | "warning";

export type IssueCode =
  | "MISSING_REQUIRED"
  | "INVALID_TYPE"
  | "INVALID_PATTERN"
  | "INVALID_ENUM"
  | "UNDECLARED_VAR"
  | "EMPTY_SECRET";

export interface AuditIssue {
  key: string;
  code: IssueCode;
  severity: IssueSeverity;
  message: string;
  redactedValue?: string;
  line?: number;
}

export interface AuditResult {
  valid: boolean;
  checkedCount: number;
  issues: AuditIssue[];
}

/** Parse and validate the shape of a JSON schema before inspecting env values. */
export function parseSchema(text: string): EnvSchema {
  const value: unknown = JSON.parse(text);
  const record = (v: unknown): v is Record<string, unknown> =>
    typeof v === "object" && v !== null && !Array.isArray(v);
  const types = new Set(["string", "number", "boolean", "url", "port", "email", "json", "enum", "cidr"]);
  if (!record(value) || !record(value.variables)) throw new Error("Invalid schema");
  for (const [key, rule] of Object.entries(value.variables)) {
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(key) || !record(rule) ||
        typeof rule.type !== "string" || !types.has(rule.type)) {
      throw new Error("Invalid schema rule");
    }
    for (const prop of ["required", "secret"]) {
      if (rule[prop] !== undefined && typeof rule[prop] !== "boolean") throw new Error("Invalid boolean rule option");
    }
    for (const prop of ["default", "description", "pattern"]) {
      if (rule[prop] !== undefined && typeof rule[prop] !== "string") throw new Error("Invalid string rule option");
    }
    if (rule.pattern !== undefined) new RegExp(rule.pattern as string);
    if (rule.type === "enum" || rule.values !== undefined) {
      if (!Array.isArray(rule.values) || !rule.values.length ||
          !rule.values.every((entry) => typeof entry === "string")) throw new Error("Invalid enum rule");
    }
  }
  return value as unknown as EnvSchema;
}
