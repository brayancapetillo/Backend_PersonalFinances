import { JOB_FREQUENCIES } from '@shared/constants/finance/schedule'
import { z } from 'zod'

/** Largest amount the column holds. */
const MAX_AMOUNT: number = 999999.99

/**
 * Creating and editing send the whole job: a change of frequency only makes
 * sense together with its day and its start.
 */
export const saveScheduledJobSchema = z.object({
  idAccount: z.number().int().positive('idAccount must be a positive integer'),
  idCategory: z.number().int().positive('idCategory must be a positive integer'),
  idTransactionType: z.number().int().positive('idTransactionType must be a positive integer'),
  name: z.string({ required_error: 'name is required' }).trim().min(1, 'name cannot be empty').max(100, 'name cannot exceed 100 characters'),
  amount: z.number().positive('amount must be a positive decimal').max(MAX_AMOUNT, `amount cannot exceed ${MAX_AMOUNT}`),
  frequency: z.enum(JOB_FREQUENCIES, { invalid_type_error: 'frequency is not valid' }),
  dayOfMonth: z.number().int().min(1, 'dayOfMonth must be between 1 and 31').max(31, 'dayOfMonth must be between 1 and 31').nullable(),
  startDate: z.string({ required_error: 'startDate is required' }).date('startDate must be date'),
  advanceWeekend: z.boolean({ required_error: 'advanceWeekend is required' })
}).refine((job) => job.frequency !== 'monthly' || job.dayOfMonth !== null, { message: 'dayOfMonth is required for a monthly job' })
