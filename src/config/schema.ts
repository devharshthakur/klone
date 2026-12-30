import { isAbsolute } from "node:path";
import { z } from "zod";

export const CloneRootSchema = z
  .string()
  .min(1)
  .refine((value) => value === "~" || value.startsWith("~/") || isAbsolute(value), {
    error: 'cloneRoot must be an absolute path or start with "~/".',
  });

export const ConfigSchema = z.object({
  cloneRoot: CloneRootSchema,
});
