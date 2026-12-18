const SENSITIVE_KEY_PATTERNS = [
  /SECRET/i,
  /TOKEN/i,
  /PASSWORD/i,
  /PASSWD/i,
  /PRIVATE_KEY/i,
  /API_KEY/i,
  /ACCESS_KEY/i,
  /CREDENTIAL/i,
  /DATABASE_URL/i,
  /CONNECTION_STRING/i,
];

/**
 * Determines whether a variable name looks sensitive even if `secret: true`
 * was omitted in the schema.
 */
export function isLikelySecretKey(key: string, explicitSecret?: boolean): boolean {
  if (explicitSecret === true) return true;
  if (explicitSecret === false) return false;
  return SENSITIVE_KEY_PATTERNS.some((pattern) => pattern.test(key));
}

/**
 * Masks sensitive values so CI logs and PR annotations never leak credentials.
 */
export function redactValue(
  key: string,
  value: string | undefined,
  explicitSecret?: boolean
): string {
  if (value === undefined) return "<undefined>";
  if (value === "") return "<empty>";

  // Never disclose a raw value, including for unclassified secrets.
  return isLikelySecretKey(key, explicitSecret)
    ? "[REDACTED]"
    : "[VALUE OMITTED]";
}
