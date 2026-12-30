import { readFile, stat } from "node:fs/promises";
import { homedir } from "node:os";
import { isAbsolute, join } from "node:path";
import { KlnError, wrapError } from "#error/index.ts";
import { errorCode } from "#shared/node.ts";
import { ConfigSchema } from "./schema.ts";

/** Resolves the config file path from `XDG_CONFIG_HOME` (if absolute) or `~/.config/kln/config.json`. */
function configFilePath(): string {
  const xdgConfigHome = process.env.XDG_CONFIG_HOME;
  const configHome =
    xdgConfigHome !== undefined && isAbsolute(xdgConfigHome)
      ? xdgConfigHome
      : join(homedir(), ".config");
  return join(configHome, "kln", "config.json");
}

/** Expands `~` or `~/` at the start of `cloneRoot` to the user's home directory. */
function expandCloneRoot(cloneRoot: string): string {
  if (cloneRoot === "~") {
    return homedir();
  }
  if (cloneRoot.startsWith("~/")) {
    return join(homedir(), cloneRoot.slice(2));
  }
  return cloneRoot;
}

export async function loadCloneRoot(): Promise<string> {
  const configPath = configFilePath();

  let contents: string;
  try {
    contents = await readFile(configPath, "utf8");
  } catch (error) {
    if (errorCode(error) === "ENOENT") {
      throw new KlnError(
        "CONFIG_NOT_FOUND",
        `Config file not found: ${configPath}. Create it with a "cloneRoot" setting.`,
        { cause: error },
      );
    }
    throw wrapError("CONFIG_INVALID", `Config file could not be read: ${configPath}`, error);
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(contents);
  } catch (error) {
    throw wrapError("CONFIG_INVALID", `Config file is not valid JSON: ${configPath}`, error);
  }

  const parsed = ConfigSchema.safeParse(parsedJson);
  if (!parsed.success) {
    throw new KlnError(
      "CONFIG_INVALID",
      `Config file must contain a valid "cloneRoot" (an absolute path or a path starting with "~/"). Check the config file: ${configPath}.`,
    );
  }

  const cloneRoot = expandCloneRoot(parsed.data.cloneRoot);

  let cloneRootStat;
  try {
    cloneRootStat = await stat(cloneRoot);
  } catch (error) {
    throw wrapError(
      "CLONE_ROOT_MISSING",
      `Clone root does not exist or is not accessible: ${cloneRoot}`,
      error,
    );
  }
  if (!cloneRootStat.isDirectory()) {
    throw new KlnError("CLONE_ROOT_NOT_DIRECTORY", `Clone root is not a directory: ${cloneRoot}.`);
  }

  return cloneRoot;
}
