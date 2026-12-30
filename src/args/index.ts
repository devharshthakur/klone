import { parse } from "@bomb.sh/args";
import { KlnError } from "#error/index.ts";
import { ParserOutputSchema } from "./schema.ts";
import {
  extractPositionals,
  findRawTokenIssue,
  hasHelpToken,
  type RawTokenIssue,
} from "./tokens.ts";

export type ParsedArgs = { kind: "help" } | { kind: "clone"; source: string; json: boolean };

const RAW_TOKEN_MESSAGES: Record<RawTokenIssue, string> = {
  doubleDash: "`--` is not supported. Pass one URL and optionally --json.",
  empty: "Arguments must not be empty. Pass one URL and optionally --json.",
  optionValue: "Options do not take values. Pass one URL and optionally --json.",
  negatedOption: "Negated options are not supported. Pass one URL and optionally --json.",
  repeatedJson: "`--json` may be passed only once. Pass one URL and optionally --json.",
};

const UNKNOWN_OPTION_MESSAGE = "Unknown option. Pass one URL and optionally --json.";
const MISSING_SOURCE_MESSAGE = "Missing URL. Pass one URL and optionally --json.";
const EXTRA_SOURCE_MESSAGE = "Pass exactly one URL and optionally --json.";

/** Builds a `KlnError` with code `INVALID_ARGUMENTS` and the given message. */
function invalidArguments(message: string): KlnError {
  return new KlnError("INVALID_ARGUMENTS", message);
}

export function parseArgs(argv: string[] = process.argv.slice(2)): ParsedArgs {
  if (hasHelpToken(argv)) {
    return { kind: "help" };
  }

  const issue = findRawTokenIssue(argv);
  if (issue !== null) {
    throw invalidArguments(RAW_TOKEN_MESSAGES[issue]);
  }

  const parsed = ParserOutputSchema.safeParse(
    parse(argv, {
      boolean: ["json", "help"],
      alias: { h: "help" },
    }),
  );
  if (
    !parsed.success &&
    parsed.error.issues.some(
      ({ code, path }) => code === "unrecognized_keys" || path[0] === "json" || path[0] === "help",
    )
  ) {
    throw invalidArguments(UNKNOWN_OPTION_MESSAGE);
  }

  // Read the source from the raw tokens because the parser coerces numeric positionals.
  const [source, ...extra] = extractPositionals(argv);
  if (source === undefined) {
    throw invalidArguments(MISSING_SOURCE_MESSAGE);
  }
  if (extra.length > 0 || !parsed.success) {
    throw invalidArguments(EXTRA_SOURCE_MESSAGE);
  }

  return { kind: "clone", source, json: parsed.data.json };
}
