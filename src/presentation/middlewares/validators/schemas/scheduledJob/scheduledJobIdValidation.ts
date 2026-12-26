import { z, ZodSchema } from 'zod'

export const scheduledJobIdSchema: ZodSchema = z.object({
  id: z.string({ required_error: 'id is required' }).regex(/^\d+$/, 'id must be a positive integer')
})
