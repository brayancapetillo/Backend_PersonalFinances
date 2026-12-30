import { MAX_AMOUNT, MIN_AMOUNT } from '@shared/constants/finance/amount'
import { concept, movementAmount } from '@presentation/middlewares/validators/schemas/shared/movementFields'
import { toDayString, today } from '@shared/utils/schedule/schedule'
import { z } from 'zod'

/** Lines of a statement that are read at once. */
const MAX_LINES: number = 500

const day = z.string({ required_error: 'day is required' }).date('day must be a date')
  .refine((value: string) => value <= toDayString(today()), { message: 'day cannot be in the future' })
const description = z.string({ required_error: 'description is required' }).max(200, 'description cannot exceed 200 characters')
const idAccount = z.number().int().positive('idAccount must be a positive integer')

/**
 * Schema to validate the statement to compare. Its amounts carry the sign.
 */
export const previewImportSchema = z.object({
  idAccount,
  lines: z.array(z.object({
    day,
    description,
    amount: z.number().max(MAX_AMOUNT, 'amount is too large').min(-MAX_AMOUNT, 'amount is too large')
      .refine((value: number) => Math.abs(value) >= MIN_AMOUNT, { message: 'amount cannot be zero' })
  })).min(1, 'lines cannot be empty').max(MAX_LINES, `lines cannot exceed ${MAX_LINES}`)
})

/**
 * Schema to validate the lines the user confirmed.
 */
export const importTransactionsSchema = z.object({
  idAccount,
  idTransactionType: z.number().int().positive('idTransactionType must be a positive integer'),
  movesBalance: z.boolean({ required_error: 'movesBalance is required' }),
  lines: z.array(z.object({
    day,
    description,
    concept,
    amount: movementAmount,
    idCategory: z.number().int().positive('idCategory must be a positive integer')
  })).min(1, 'lines cannot be empty').max(MAX_LINES, `lines cannot exceed ${MAX_LINES}`)
})
