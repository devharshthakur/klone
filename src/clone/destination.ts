import { mkdir, rmdir } from "node:fs/promises";
import { KlnError, wrapError } from "#error/index.ts";
import { errorCode } from "#shared/node.ts";

/** Creates the destination directory, throwing `DESTINATION_EXISTS` or `DESTINATION_CREATE_FAILED` on failure. */
export async function reserveDestination(destination: string): Promise<void> {
  try {
    await mkdir(destination);
  } catch (error) {
    if (errorCode(error) === "EEXIST") {
      throw new KlnError("DESTINATION_EXISTS", `Destination already exists: ${destination}.`, {
        cause: error,
      });
    }
    throw wrapError(
      "DESTINATION_CREATE_FAILED",
      `Could not create the destination folder: ${destination}`,
      error,
    );
  }
}

/** Removes `destination` only if it is empty, returning whether removal succeeded. */
export async function removeEmptyDestination(destination: string): Promise<boolean> {
  try {
    await rmdir(destination);
    return true;
  } catch {
    return false;
  }
}
