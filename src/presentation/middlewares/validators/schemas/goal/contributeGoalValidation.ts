import { MAX_AMOUNT } from '@shared/constants/finance/amount'
import { pastMoment } from '@presentation/middlewares/validators/schemas/shared/movementFields'
import { z } from 'zod'

/**
 * A movement, not a balance. Zero is refused because it would be a write that
 * changes nothing. A negative amount takes money out of the goal, and then it
 * has to say why.
 */
export const contributeGoalSchema = z.object({
  amount: z.number({ required_error: 'amount is required' })
    .min(-MAX_AMOUNT, 'amount is too large').max(MAX_AMOUNT, 'amount is too large')
    .refine((value: number) => value !== 0, { message: 'amount cannot be zero' }),
  note: z.string().max(200, 'note cannot exceed 200 characters').optional(),
  movementDate: pastMoment('movementDate').optional()
}).refine(({ amount, note }) => amount > 0 || (note ?? '').trim() !== '', { message: 'a withdrawal needs a reason', path: ['note'] })
