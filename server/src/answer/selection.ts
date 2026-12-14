import { z } from 'zod';

/** The only shape a model may reply with. */
export const selectionSchema = z.object({
  status: z.enum(['answered', 'not_covered', 'emergency']),
  matches: z.array(z.object({ noteId: z.string(), quote: z.string() })),
  conflict: z.boolean(),
});
export type Selection = z.infer<typeof selectionSchema>;
