import { z } from 'zod'

export const goalSchema = z.object({
  id: z.string({ required_error: 'id is required' }).regex(/^\d+$/, 'id must be a positive integer'),
  name: z.string({ required_error: 'name is required' }).trim().min(1, 'name cannot be empty').max(100, 'name cannot exceed 100 characters'),
  targetAmount: z.number().positive('targetAmount must be a positive decimal'),
  currentAmount: z.number().nonnegative('currentAmount cannot be negative'),
  targetDate: z.string({ required_error: 'targetDate is required' }).nonempty('targetDate cannot be empty').refine((val) => !isNaN(Date.parse(val)), { message: 'targetDate must be a valid date' })
})
