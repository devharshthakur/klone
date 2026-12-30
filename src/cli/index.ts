import { parseArgs } from "#args/index.ts";
import { cloneRepository } from "#clone/index.ts";
import { HELP } from "./help.ts";
import { writeError, writeSuccess } from "./output.ts";

export async function cli(argv: string[] = process.argv.slice(2)): Promise<number> {
  const json = argv.includes("--json");

  try {
    const parsed = parseArgs(argv);
    if (parsed.kind === "help") {
      process.stdout.write(HELP);
      return 0;
    }

    const destination = await cloneRepository(parsed);
    writeSuccess(destination, parsed.json);
    return 0;
  } catch (error) {
    return writeError(error, json);
  }
}
