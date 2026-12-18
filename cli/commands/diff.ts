import fs from "node:fs";
import { parseDotEnv } from "../../packages/core/parser.js";

export function runDiffCommand(leftPath: string, rightPath: string): number {
  if (!fs.existsSync(leftPath) || !fs.existsSync(rightPath)) {
    console.error("Both env files must exist to run diff.");
    return 2;
  }

  const left = parseDotEnv(fs.readFileSync(leftPath, "utf8"));
  const right = parseDotEnv(fs.readFileSync(rightPath, "utf8"));

  const leftKeys = new Set(Object.keys(left));
  const rightKeys = new Set(Object.keys(right));

  const missingInRight = [...leftKeys].filter((k) => !rightKeys.has(k));
  const extraInRight = [...rightKeys].filter((k) => !leftKeys.has(k));

  if (missingInRight.length === 0 && extraInRight.length === 0) {
    console.log(`No key drift between '${leftPath}' and '${rightPath}'.`);
    return 0;
  }

  if (missingInRight.length > 0) {
    console.log(`Missing in ${rightPath}: ${missingInRight.join(", ")}`);
  }
  if (extraInRight.length > 0) {
    console.log(`Extra in ${rightPath}: ${extraInRight.join(", ")}`);
  }

  return 1;
}
