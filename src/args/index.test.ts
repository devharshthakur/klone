import { expect, it } from "vite-plus/test";
import { parseArgs } from "./index.ts";

it.each([{ argv: ["-h"] }, { argv: ["--help"] }, { argv: ["--bad", "--", "", "--help"] }])(
  "prioritizes help in $argv",
  ({ argv }) => {
    expect(parseArgs(argv)).toEqual({ kind: "help" });
  },
);

it.each([
  { argv: ["owner/repo"], source: "owner/repo", json: false },
  { argv: ["owner/repo", "--json"], source: "owner/repo", json: true },
  { argv: ["--json", "owner/repo"], source: "owner/repo", json: true },
  { argv: ["00042"], source: "00042", json: false },
  { argv: ["-"], source: "-", json: false },
])("preserves the source in $argv", ({ argv, source, json }) => {
  expect(parseArgs(argv)).toEqual({ kind: "clone", source, json });
});

it.each([
  { argv: [], message: "Missing URL." },
  { argv: ["--json"], message: "Missing URL." },
  { argv: ["a/b", "c/d"], message: "Pass exactly one URL" },
  { argv: ["a/b", "--json", "false"], message: "Pass exactly one URL" },
  { argv: ["a/b", "--"], message: "`--` is not supported." },
  { argv: ["a/b", ""], message: "Arguments must not be empty." },
  { argv: ["a/b", "--json=false"], message: "Options do not take values." },
  { argv: ["a/b", "--help=true"], message: "Options do not take values." },
  { argv: ["a/b", "-h=true"], message: "Options do not take values." },
  { argv: ["a/b", "--no-json"], message: "Negated options are not supported." },
  { argv: ["a/b", "--json", "--json"], message: "`--json` may be passed only once." },
  { argv: ["a/b", "--verbose"], message: "Unknown option." },
  { argv: ["a/b", "-j"], message: "Unknown option." },
])("rejects $argv: $message", ({ argv, message }) => {
  expect(() => parseArgs(argv)).toThrow(
    expect.objectContaining({
      code: "INVALID_ARGUMENTS",
      message: expect.stringContaining(message),
    }),
  );
});
