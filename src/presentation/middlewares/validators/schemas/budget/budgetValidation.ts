import { z } from 'zod'

export const budgetSchema = z.object({
  id: z.string({ required_error: 'id is required' }).regex(/^\d+$/, 'id must be a positive integer'),
  idCategory: z.number().int().positive('idCategory must be a positive integer'),
  amount: z.number().positive('amount must be a positive decimal'),
  startDate: z.string({ required_error: 'startDate is required' }).nonempty('startDate cannot be empty').refine((val) => !isNaN(Date.parse(val)), { message: 'startDate must be a valid date' }),
  endDate: z.string({ required_error: 'endDate is required' }).nonempty('endDate cannot be empty').refine((val) => !isNaN(Date.parse(val)), { message: 'endDate must be a valid date' })
})
