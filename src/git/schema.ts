import { isAbsolute } from "node:path";
import { z } from "zod";

export const CloneOptionsSchema = z.object({
  destination: z.string().refine((value) => isAbsolute(value), {
    error: "Clone destination must be an absolute path.",
  }),
  json: z.boolean().optional(),
});

export type CloneOptions = z.infer<typeof CloneOptionsSchema>;
