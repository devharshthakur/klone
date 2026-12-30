import { anyOf, createRegExp, exactly } from "magic-regexp";

/** Classifies an unsupported raw token found by {@link findRawTokenIssue} (`--`, empty, valued flag, `--no-*`, or repeated `--json`). */
export type RawTokenIssue =
  | "doubleDash"
  | "empty"
  | "optionValue"
  | "negatedOption"
  | "repeatedJson";

const DOUBLE_DASH_TOKEN = createRegExp(exactly("--").at.lineStart().at.lineEnd());
const NEGATED_OPTION_PREFIX = createRegExp(exactly("--no-").at.lineStart());
const DOCUMENTED_OPTION_WITH_VALUE = createRegExp(
  exactly(anyOf(exactly("--json"), exactly("--help"), exactly("-h")), exactly("=")).at.lineStart(),
);

/** Returns true if `-h` or `--help` appears in the raw arguments. */
export function hasHelpToken(argv: readonly string[]): boolean {
  return argv.some((token) => token === "-h" || token === "--help");
}

/** Finds unsupported raw tokens (empty, `--`, `--no-*`, repeated `--json`, or valued flags). */
export function findRawTokenIssue(argv: readonly string[]): RawTokenIssue | null {
  let jsonCount = 0;

  for (const token of argv) {
    if (token === "") {
      return "empty";
    }
    if (DOUBLE_DASH_TOKEN.test(token)) {
      return "doubleDash";
    }
    if (NEGATED_OPTION_PREFIX.test(token)) {
      return "negatedOption";
    }
    if (token === "--json") {
      jsonCount += 1;
      if (jsonCount > 1) {
        return "repeatedJson";
      }
      continue;
    }
    if (DOCUMENTED_OPTION_WITH_VALUE.test(token)) {
      return "optionValue";
    }
  }

  return null;
}

/** Returns positional arguments (tokens that are `-` or do not start with `-`). */
export function extractPositionals(argv: readonly string[]): string[] {
  return argv.filter((token) => token === "-" || !token.startsWith("-"));
}
