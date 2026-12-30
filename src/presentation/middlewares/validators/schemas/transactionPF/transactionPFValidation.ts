// -Shared field's import
import { concept, movementAmount, pastMoment } from '@presentation/middlewares/validators/schemas/shared/movementFields'

// -Zod's import
import { z } from 'zod'

export const transactionPFSchema = z.object({
  id: z.number().int().positive('id must be a positive integer'),
  idCategory: z.number().int().positive('idCategory must be a positive integer'),
  idAccount: z.number().int().positive('idAccount must be a positive integer'),
  amount: movementAmount,
  transactionDate: pastMoment('transactionDate'),
  idTransactionType: z.number().int().positive('idTransactionType must be a positive integer'),
  thirdParties: z.boolean({ required_error: 'thirdParties is required' }),
  concept,
  description: z.string({ required_error: 'description is required' }).max(1000, 'description cannot exceed 1000 characters')
})
