import { MAX_AMOUNT } from '@shared/constants/finance/amount'
import { z } from 'zod'

export const goalSchema = z.object({
  id: z.string({ required_error: 'id is required' }).regex(/^\d+$/, 'id must be a positive integer'),
  name: z.string({ required_error: 'name is required' }).trim().min(1, 'name cannot be empty').max(100, 'name cannot exceed 100 characters'),
  targetAmount: z.number().positive('targetAmount must be a positive decimal').max(MAX_AMOUNT, 'targetAmount is too large'),
  idAccount: z.number().int().positive('idAccount must be a positive integer').nullable(),
  currentAmount: z.number().nonnegative('currentAmount cannot be negative'),
  targetDate: z.string({ required_error: 'targetDate is required' }).nonempty('targetDate cannot be empty').refine((val) => !isNaN(Date.parse(val)), { message: 'targetDate must be a valid date' })
})
