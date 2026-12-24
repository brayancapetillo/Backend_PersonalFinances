// -Zod's import
import { z } from 'zod'

/** Query accepted by GET /_api/v/summary. Both bounds are required: the
 *  dashboard always asks about a concrete period. */
export const getSummarySchema = z.object({
  from: z.string({ required_error: 'from is required' }).refine((value) => !isNaN(Date.parse(value)), { message: 'from must be a valid date' }),
  to: z.string({ required_error: 'to is required' }).refine((value) => !isNaN(Date.parse(value)), { message: 'to must be a valid date' })
})
