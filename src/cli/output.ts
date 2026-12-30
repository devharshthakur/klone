import { toKlnError } from "#error/index.ts";

/** Writes the cloned destination path to stdout as plain text or a JSON success object. */
export function writeSuccess(destination: string, json: boolean): void {
  process.stdout.write(
    json ? `${JSON.stringify({ ok: true, path: destination })}\n` : `${destination}\n`,
  );
}

/** Writes a `KlnError` as JSON to stdout or plain text to stderr, returning its exit code. */
export function writeError(error: unknown, json: boolean): number {
  const klnError = toKlnError(error);
  if (json) {
    process.stdout.write(`${JSON.stringify({ ok: false, error: klnError.toJSON() })}\n`);
  } else {
    process.stderr.write(`kln: [${klnError.code}] ${klnError.message}\n`);
  }
  return klnError.processExitCode;
}
