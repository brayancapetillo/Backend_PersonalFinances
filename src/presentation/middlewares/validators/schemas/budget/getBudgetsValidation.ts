import { z } from 'zod'

export const getBudgetsSchema = z.object({
  from: z.string({ required_error: 'from is required' }).refine((val) => !isNaN(Date.parse(val)), { message: 'from must be a valid date' }),
  to: z.string({ required_error: 'to is required' }).refine((val) => !isNaN(Date.parse(val)), { message: 'to must be a valid date' })
})
