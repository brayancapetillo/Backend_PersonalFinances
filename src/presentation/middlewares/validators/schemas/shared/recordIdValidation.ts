import { z, ZodSchema } from 'zod'

/** Identifier of a record in the route. */
export const recordIdSchema: ZodSchema = z.object({
  id: z.string({ required_error: 'id is required' }).regex(/^[1-9]\d*$/, 'id must be a positive integer')
})
