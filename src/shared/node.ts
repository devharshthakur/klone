import { z } from "zod";

const ErrorWithCodeSchema = z.object({ code: z.string() });

/** Returns the string `code` property of an error-like value, or `undefined` if absent. */
export function errorCode(error: unknown): string | undefined {
  const parsed = ErrorWithCodeSchema.safeParse(error);
  return parsed.success ? parsed.data.code : undefined;
}
