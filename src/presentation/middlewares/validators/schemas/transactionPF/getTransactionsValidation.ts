// -Zod's import
import { z } from 'zod'

/** Query accepted by GET /_api/v/transaction. */
export const getTransactionsSchema = z.object({
  from: z.string().refine((value) => !isNaN(Date.parse(value)), { message: 'from must be a valid date' }).optional(),
  to: z.string().refine((value) => !isNaN(Date.parse(value)), { message: 'to must be a valid date' }).optional(),
  limit: z.string().regex(/^[1-9]\d*$/, 'limit must be a positive integer').optional(),
  order: z.enum(['asc', 'desc'], { invalid_type_error: 'order must be asc or desc' }).optional()
})
