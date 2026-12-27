import { z } from 'zod'

export const setScheduledJobActiveSchema = z.object({
  isActive: z.boolean({ required_error: 'isActive is required' })
})
