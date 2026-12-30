import { spawn } from "node:child_process";

export interface CommandResult {
  exitCode: number | null;
  signal: NodeJS.Signals | null;
}

export interface ExecuteCommandOptions {
  stdio?: "inherit" | "ignore";
  env?: NodeJS.ProcessEnv;
  signal?: AbortSignal;
}

/** Spawns a child process without a shell, killing it with SIGTERM on abort, and resolves on close. */
export function executeCommand(
  command: string,
  args: string[],
  options: ExecuteCommandOptions = {},
): Promise<CommandResult> {
  return new Promise<CommandResult>((resolve, reject) => {
    const child = spawn(command, args, {
      shell: false,
      stdio: options.stdio ?? "inherit",
      env: options.env ?? process.env,
    });

    const onAbort = (): void => {
      child.kill("SIGTERM");
    };

    if (options.signal?.aborted) {
      onAbort();
    } else {
      options.signal?.addEventListener("abort", onAbort, { once: true });
    }

    child.once("error", (error) => {
      options.signal?.removeEventListener("abort", onAbort);
      reject(error);
    });
    child.once("close", (exitCode, signal) => {
      options.signal?.removeEventListener("abort", onAbort);
      resolve({ exitCode, signal });
    });
  });
}
