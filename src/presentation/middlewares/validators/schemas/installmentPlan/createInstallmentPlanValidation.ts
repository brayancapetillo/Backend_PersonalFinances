import { movementAmount } from '@presentation/middlewares/validators/schemas/shared/movementFields'
import { MAX_INSTALLMENTS } from '@shared/utils/finance/installments'
import { toDayString, today } from '@shared/utils/schedule/schedule'
import { z } from 'zod'

/**
 * Schema to validate a purchase in installments.
 */
export const createInstallmentPlanSchema = z.object({
  idAccount: z.number().int().positive('idAccount must be a positive integer'),
  idCategory: z.number().int().positive('idCategory must be a positive integer'),
  idTransactionType: z.number().int().positive('idTransactionType must be a positive integer'),
  description: z.string({ required_error: 'description is required' }).trim().min(1, 'description cannot be empty').max(100, 'description cannot exceed 100 characters'),
  totalAmount: movementAmount,
  months: z.number().int().min(2, 'months must be at least 2').max(MAX_INSTALLMENTS, `months cannot exceed ${MAX_INSTALLMENTS}`),
  purchaseDate: z.string({ required_error: 'purchaseDate is required' }).date('purchaseDate must be a date')
    .refine((value: string) => value <= toDayString(today()), { message: 'purchaseDate cannot be in the future' }),
  paidBefore: z.number().int().min(0, 'paidBefore cannot be negative')
}).refine((plan) => plan.paidBefore < plan.months, { message: 'paidBefore must be less than months' })
