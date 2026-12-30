import { z } from "zod";

export const ParserOutputSchema = z.strictObject({
  _: z.array(z.unknown()).length(1),
  json: z.boolean().default(false),
  help: z.boolean().optional(),
});
