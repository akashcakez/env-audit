export interface ParsedEnvEntry {
  key: string;
  value: string;
  line: number;
}

export type ParsedEnvMap = Record<string, ParsedEnvEntry>;

/**
 * Parses a .env formatted string into structured entries with line numbers.
 * Supports comments, export prefixes, single/double quotes, and inline escapes.
 */
export function parseDotEnv(content: string): ParsedEnvMap {
  const result: ParsedEnvMap = Object.create(null);
  const lines = content.split(/\r?\n/);

  for (let i = 0; i < lines.length; i++) {
    const lineNumber = i + 1;
    const rawLine = lines[i].trim();

    if (!rawLine || rawLine.startsWith("#")) {
      continue;
    }

    const normalized = rawLine.startsWith("export ")
      ? rawLine.slice(7).trim()
      : rawLine;

    const eqIndex = normalized.indexOf("=");
    if (eqIndex === -1) {
      continue;
    }

    const key = normalized.slice(0, eqIndex).trim();
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(key)) {
      continue;
    }

    let rawValue = normalized.slice(eqIndex + 1).trim();

    if (
      (rawValue.startsWith('"') && rawValue.endsWith('"')) ||
      (rawValue.startsWith("'") && rawValue.endsWith("'"))
    ) {
      const quote = rawValue[0];
      rawValue = rawValue.slice(1, -1);
      if (quote === '"') {
        rawValue = rawValue.replace(/\\n/g, "\n").replace(/\\"/g, '"');
      }
    } else {
      const commentIdx = rawValue.indexOf(" #");
      if (commentIdx !== -1) {
        rawValue = rawValue.slice(0, commentIdx).trim();
      }
    }

    result[key] = {
      key,
      value: rawValue,
      line: lineNumber,
    };
  }

  return result;
}

/**
 * Scans source code text for common environment variable references
 * across Node.js, Python, Go, and Docker/Shell configs.
 */
export function extractCodeEnvReferences(source: string): Set<string> {
  const found = new Set<string>();
  const patterns = [
    /process\.env\.([A-Z_][A-Z0-9_]*)/g,
    /process\.env\[['"]([A-Z_][A-Z0-9_]*)['"]\]/g,
    /import\.meta\.env\.([A-Z_][A-Z0-9_]*)/g,
    /os\.getenv\(['"]([A-Z_][A-Z0-9_]*)['"]/g,
    /os\.environ\[['"]([A-Z_][A-Z0-9_]*)['"]\]/g,
    /os\.Getenv\(['"]([A-Z_][A-Z0-9_]*)['"]\)/g,
  ];

  for (const regex of patterns) {
    let match: RegExpExecArray | null;
    while ((match = regex.exec(source)) !== null) {
      if (match[1]) {
        found.add(match[1]);
      }
    }
  }

  return found;
}
