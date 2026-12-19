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
    const quote = rawValue[0];

    // Only accept a closing quote followed by whitespace or a comment.
    // Keep physical newlines and the original assignment line number.
    if (quote === '"' || quote === "'") {
      let candidate = lines[i].slice(lines[i].indexOf("=") + 1).trimStart();
      let closing = -1;
      let lastLine = i;
      let scanFrom = 1;
      for (;;) {
        for (let pos = scanFrom; pos < candidate.length; pos++) {
          if (candidate[pos] !== quote) continue;
          if (quote === '"') {
            let escapes = 0;
            for (let j = pos - 1; j >= 0 && candidate[j] === "\\"; j--) escapes++;
            if (escapes % 2 === 1) continue;
          }
          if (/^\s*(?:#.*)?$/.test(candidate.slice(pos + 1))) {
            closing = pos;
            break;
          }
        }
        if (closing >= 0 || lastLine + 1 >= lines.length) break;
        scanFrom = candidate.length;
        candidate += "\n" + lines[++lastLine];
      }
      if (closing >= 0) {
        rawValue = candidate.slice(1, closing);
        i = lastLine;
        if (quote === '"') {
          rawValue = rawValue.replace(/\\([n"\\])/g, (_, char: string) =>
            char === "n" ? "\n" : char
          );
        }
      }
    } else {
      const commentIdx = rawValue.indexOf(" #");
      if (commentIdx !== -1) rawValue = rawValue.slice(0, commentIdx).trim();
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
