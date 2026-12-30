import { KlnError, wrapError } from "#error/index.ts";
import { errorCode } from "#shared/node.ts";
import type { Source } from "#source/index.ts";
import { executeCommand, type CommandResult } from "./command.ts";
import { CloneOptionsSchema, type CloneOptions } from "./schema.ts";

const COMMAND_ERRORS = {
  git: {
    notFound: ["GIT_NOT_FOUND", "Git was not found on PATH."],
    spawnFailed: ["GIT_SPAWN_FAILED", "Failed to start Git"],
  },
  gh: {
    notFound: ["GH_NOT_FOUND", "GitHub CLI (gh) was not found on PATH."],
    spawnFailed: ["GH_SPAWN_FAILED", "Failed to start GitHub CLI (gh)"],
  },
} as const;

/** Maps a `git`/`gh` spawn failure to a `KlnError` (`ENOENT` → not-found, otherwise spawn-failed). */
function toCloneError(command: keyof typeof COMMAND_ERRORS, error: unknown): KlnError {
  const notFound = errorCode(error) === "ENOENT";
  const [code, message] = COMMAND_ERRORS[command][notFound ? "notFound" : "spawnFailed"];
  return notFound ? new KlnError(code, message, { cause: error }) : wrapError(code, message, error);
}

/** Runs `git clone` or `gh repo clone` for the source into an absolute destination path. */
export async function cloneSource(
  source: Source,
  options: CloneOptions & { signal?: AbortSignal },
): Promise<CommandResult> {
  const parsed = CloneOptionsSchema.safeParse(options);
  if (!parsed.success) {
    throw new TypeError("Clone destination must be an absolute path.");
  }

  const { destination, json } = parsed.data;
  const isGh = source.kind === "gh";
  const command = isGh ? "gh" : "git";
  const args = isGh
    ? ["repo", "clone", source.repository, destination]
    : ["clone", "--", source.url, destination];

  try {
    return await executeCommand(command, args, {
      stdio: json ? "ignore" : "inherit",
      env: json ? { ...process.env, GIT_TERMINAL_PROMPT: "0" } : process.env,
      signal: options.signal,
    });
  } catch (error) {
    throw toCloneError(command, error);
  }
}
