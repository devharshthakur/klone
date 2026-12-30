import { join } from "node:path";
import type { ParsedArgs } from "#args/index.ts";
import { loadCloneRoot } from "#config/index.ts";
import { KlnError } from "#error/index.ts";
import { cloneSource } from "#git/index.ts";
import { classifySource } from "#source/index.ts";
import { removeEmptyDestination, reserveDestination } from "./destination.ts";
import { watchInterruptSignals } from "./signals.ts";

type CloneArgs = Extract<ParsedArgs, { kind: "clone" }>;

/** Appends a cleanup note to clone failure messages, stating whether an empty folder was removed. */
function cleanupSuffix(removed: boolean, destination: string): string {
  return removed
    ? " Removed the empty destination folder."
    : ` Partial files may remain at ${destination}.`;
}

export async function cloneRepository(args: CloneArgs): Promise<string> {
  const source = classifySource(args.source);
  const cloneRoot = await loadCloneRoot();
  const destination = join(cloneRoot, source.name);
  const controller = new AbortController();
  const signals = watchInterruptSignals((signal) => controller.abort(signal));

  try {
    await reserveDestination(destination);

    const outcome = controller.signal.aborted
      ? null
      : await cloneSource(source, {
          destination,
          json: args.json,
          signal: controller.signal,
        }).catch((error: unknown) => ({ error }));
    const result = outcome && "exitCode" in outcome ? outcome : null;
    const signal = signals.signal() ?? result?.signal ?? null;
    const exitCode = result?.exitCode ?? null;

    if (signal === null && exitCode === 0) {
      return destination;
    }

    const removed = await removeEmptyDestination(destination);
    if (signal !== null) {
      throw new KlnError(
        "INTERRUPTED",
        `Git clone was interrupted by ${signal}.${cleanupSuffix(removed, destination)}`,
        { gitSignal: signal },
      );
    }

    if (outcome && "error" in outcome) {
      throw outcome.error;
    }

    throw new KlnError(
      "CLONE_FAILED",
      exitCode === null
        ? `Git clone failed.${cleanupSuffix(removed, destination)}`
        : `Git clone failed with exit code ${exitCode}.${cleanupSuffix(removed, destination)}`,
      exitCode === null ? {} : { gitExitCode: exitCode },
    );
  } finally {
    signals.stop();
  }
}
