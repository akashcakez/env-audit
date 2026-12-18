import { ParsedEnvMap } from "./parser.js";
import { isLikelySecretKey, redactValue } from "./redactor.js";
import { AuditIssue, AuditResult, EnvSchema, EnvVarRule } from "./schema.js";

export interface ValidateOptions {
  strict?: boolean;
}

const IPV4_CIDR_REGEX =
  /^(?:(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\.){3}(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\/(?:3[0-2]|[12]?\d)$/;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function checkType(value: string, rule: EnvVarRule): string | null {
  switch (rule.type) {
    case "string":
      return null;
    case "number": {
      const num = Number(value);
      return Number.isFinite(num) && value.trim() !== ""
        ? null
        : "Expected a valid finite number";
    }
    case "port": {
      const port = Number(value);
      return Number.isInteger(port) && port >= 1 && port <= 65535
        ? null
        : "Expected a valid TCP/UDP port between 1 and 65535";
    }
    case "boolean": {
      const normalized = value.toLowerCase();
      return ["true", "false", "1", "0", "yes", "no"].includes(normalized)
        ? null
        : "Expected a boolean (true, false, 1, 0, yes, no)";
    }
    case "url": {
      try {
        new URL(value);
        return null;
      } catch {
        return "Expected a valid URL including protocol (e.g. https://...)";
      }
    }
    case "email":
      return EMAIL_REGEX.test(value) ? null : "Expected a valid email address";
    case "json": {
      try {
        JSON.parse(value);
        return null;
      } catch {
        return "Expected valid JSON string";
      }
    }
    case "cidr":
      return IPV4_CIDR_REGEX.test(value)
        ? null
        : "Expected a valid IPv4 CIDR block (e.g. 10.0.0.0/16)";
    case "enum": {
      const allowed = rule.values ?? [];
      return allowed.includes(value)
        ? null
        : "Expected one of the configured enum values";
    }
    default:
      return "Unsupported rule type";
  }
}

export function validateEnv(
  envMap: ParsedEnvMap,
  schema: EnvSchema,
  options: ValidateOptions = {}
): AuditResult {
  const issues: AuditIssue[] = [];
  const declaredKeys = new Set(Object.keys(schema.variables));

  for (const [key, rule] of Object.entries(schema.variables)) {
    const entry = Object.hasOwn(envMap, key) ? envMap[key] : undefined;
    const effectiveValue = entry?.value ?? rule.default;
    const isRequired = rule.required !== false;

    if (effectiveValue === undefined || effectiveValue === "") {
      if (isRequired) {
        issues.push({
          key,
          code: isLikelySecretKey(key, rule.secret)
            ? "EMPTY_SECRET"
            : "MISSING_REQUIRED",
          severity: "error",
          message: `Required variable '${key}' is missing or empty.`,
          line: entry?.line,
        });
      }
      continue;
    }

    const typeError = checkType(effectiveValue, rule);
    if (typeError) {
      issues.push({
        key,
        code: rule.type === "enum" ? "INVALID_ENUM" : "INVALID_TYPE",
        severity: "error",
        message: `Invalid value for '${key}': ${typeError}.`,
        redactedValue: redactValue(key, effectiveValue, rule.secret),
        line: entry?.line,
      });
      continue;
    }

    if (rule.pattern) {
      const regex = new RegExp(rule.pattern);
      if (!regex.test(effectiveValue)) {
        issues.push({
          key,
          code: "INVALID_PATTERN",
          severity: "error",
          message: `Value for '${key}' does not match the required pattern.`,
          redactedValue: redactValue(key, effectiveValue, rule.secret),
          line: entry?.line,
        });
      }
    }
  }

  for (const [key, entry] of Object.entries(envMap)) {
    if (!declaredKeys.has(key)) {
      issues.push({
        key,
        code: "UNDECLARED_VAR",
        severity: options.strict ? "error" : "warning",
        message: `Variable '${key}' is present in env file but not declared in schema.`,
        redactedValue: redactValue(key, entry.value),
        line: entry.line,
      });
    }
  }

  const hasErrors = issues.some((i) => i.severity === "error");

  return {
    valid: !hasErrors,
    checkedCount: Object.keys(schema.variables).length,
    issues,
  };
}
