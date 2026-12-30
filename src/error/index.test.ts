import { expect, it } from "vite-plus/test";
import { KlnError, toKlnError, wrapError, type KlnErrorCode } from "./index.ts";

const exitCodes: Record<KlnErrorCode, 1 | 2> = {
  INVALID_ARGUMENTS: 2,
  INVALID_SOURCE: 2,
  CONFIG_NOT_FOUND: 1,
  CONFIG_INVALID: 1,
  CLONE_ROOT_MISSING: 1,
  CLONE_ROOT_NOT_DIRECTORY: 1,
  DESTINATION_EXISTS: 1,
  DESTINATION_CREATE_FAILED: 1,
  GIT_NOT_FOUND: 1,
  GIT_SPAWN_FAILED: 1,
  GH_NOT_FOUND: 1,
  GH_SPAWN_FAILED: 1,
  CLONE_FAILED: 1,
  INTERRUPTED: 1,
  INTERNAL_ERROR: 1,
};

it("maps user input errors to exit 2 and operational errors to exit 1", () => {
  for (const code of Object.keys(exitCodes) as KlnErrorCode[]) {
    expect(new KlnError(code, "message").processExitCode, code).toBe(exitCodes[code]);
  }
});

it("includes optional child process details in JSON but excludes the cause", () => {
  expect(new KlnError("INVALID_SOURCE", "Bad source").toJSON()).toEqual({
    code: "INVALID_SOURCE",
    message: "Bad source",
  });
  expect(
    new KlnError("CLONE_FAILED", "Clone failed", {
      gitExitCode: 0,
      gitSignal: "SIGTERM",
      cause: new Error("not public"),
    }).toJSON(),
  ).toEqual({
    code: "CLONE_FAILED",
    message: "Clone failed",
    gitExitCode: 0,
    gitSignal: "SIGTERM",
  });
});

it.each([
  { cause: new Error("details"), message: "Summary: details" },
  { cause: 42, message: "Summary: 42" },
  { cause: new Error(""), message: "Summary" },
  { cause: Object.create(null) as unknown, message: "Summary" },
])("wraps a cause as $message", ({ cause, message }) => {
  const error = wrapError("CONFIG_INVALID", "Summary", cause);
  expect(error).toBeInstanceOf(KlnError);
  expect(error).toMatchObject({ name: "KlnError", code: "CONFIG_INVALID", message });
  expect(error.cause).toBe(cause);
});

it("preserves known errors and wraps unexpected failures", () => {
  const known = new KlnError("INVALID_ARGUMENTS", "Bad arguments");
  expect(toKlnError(known)).toBe(known);
  expect(toKlnError("unexpected")).toMatchObject({
    code: "INTERNAL_ERROR",
    message: "An unexpected internal error occurred: unexpected",
    cause: "unexpected",
  });
});
