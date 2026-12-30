import { PROCESS_EXIT_CODES, type KlnErrorCode } from "./code.ts";

export type { KlnErrorCode };

export interface KlnErrorJSON {
  code: KlnErrorCode;
  message: string;
  gitExitCode?: number;
  gitSignal?: NodeJS.Signals;
}

export interface KlnErrorOptions {
  gitExitCode?: number;
  gitSignal?: NodeJS.Signals;
  cause?: unknown;
}

export class KlnError extends Error {
  readonly code: KlnErrorCode;
  readonly processExitCode: 1 | 2;
  readonly gitExitCode?: number;
  readonly gitSignal?: NodeJS.Signals;

  constructor(code: KlnErrorCode, message: string, options: KlnErrorOptions = {}) {
    super(message, "cause" in options ? { cause: options.cause } : undefined);
    this.name = "KlnError";
    this.code = code;
    this.processExitCode = PROCESS_EXIT_CODES[code];
    this.gitExitCode = options.gitExitCode;
    this.gitSignal = options.gitSignal;
  }

  toJSON(): KlnErrorJSON {
    return {
      code: this.code,
      message: this.message,
      ...(this.gitExitCode !== undefined ? { gitExitCode: this.gitExitCode } : {}),
      ...(this.gitSignal !== undefined ? { gitSignal: this.gitSignal } : {}),
    };
  }
}

export function wrapError(code: KlnErrorCode, summary: string, cause: unknown): KlnError {
  let reason: string;
  try {
    reason = cause instanceof Error ? cause.message : String(cause);
  } catch {
    return new KlnError(code, summary, { cause });
  }
  return new KlnError(code, reason ? `${summary}: ${reason}` : summary, { cause });
}

/** Returns `error` if it is a `KlnError`, otherwise wraps it as `INTERNAL_ERROR`. */
export function toKlnError(error: unknown): KlnError {
  if (error instanceof KlnError) {
    return error;
  }
  return wrapError("INTERNAL_ERROR", "An unexpected internal error occurred", error);
}
