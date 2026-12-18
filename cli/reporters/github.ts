import { AuditResult } from "../../packages/core/schema.js";

function escapeData(value: string): string {
  return value.replace(/%/g, "%25").replace(/\r/g, "%0D").replace(/\n/g, "%0A");
}
function escapeProperty(value: string): string {
  return escapeData(value).replace(/:/g, "%3A").replace(/,/g, "%2C");
}
function escapeMarkdown(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/\|/g, "&#124;").replace(/`/g, "&#96;").replace(/[\r\n]/g, " ");
}

export function formatGitHubAnnotations(result: AuditResult, envFilePath: string): string {
  const lines: string[] = [];
  for (const issue of result.issues) {
    const level = issue.severity === "error" ? "error" : "warning";
    const linePart = issue.line ? `,line=${issue.line}` : "";
    const valueNote = issue.redactedValue ? ` (received: ${issue.redactedValue})` : "";
    lines.push(`::${level} file=${escapeProperty(envFilePath)}${linePart},title=env-audit [${issue.code}]::${escapeData(issue.message + valueNote)}`);
  }
  return lines.join("\n");
}

export function formatMarkdownSummary(result: AuditResult, envFilePath: string): string {
  const status = result.valid ? "PASSED" : "FAILED";
  const lines = [
    `### env-audit Report: ${status}`, "",
    `- **Target file:** ${escapeMarkdown(envFilePath)}`,
    `- **Schema keys checked:** ${result.checkedCount}`,
    `- **Issues found:** ${result.issues.length}`, "",
  ];
  if (result.issues.length > 0) {
    lines.push("| Severity | Key | Code | Details | Line |", "| :--- | :--- | :--- | :--- | :--- |");
    for (const issue of result.issues) {
      lines.push(`| ${issue.severity.toUpperCase()} | ${escapeMarkdown(issue.key)} | ${issue.code} | ${escapeMarkdown(issue.message)} | ${issue.line ?? "-"} |`);
    }
  } else {
    lines.push("All declared environment variables passed schema validation.");
  }
  return lines.join("\n");
}
