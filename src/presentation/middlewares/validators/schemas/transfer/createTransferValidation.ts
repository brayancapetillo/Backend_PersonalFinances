// -Shared field's import
import { movementAmount, pastMoment } from '@presentation/middlewares/validators/schemas/shared/movementFields'

// -Zod's import
import { z } from 'zod'

/** Body of POST /_api/v/transfer. */
export const createTransferSchema = z.object({
  idFromAccount: z.number().int().positive('idFromAccount must be a positive integer'),
  idToAccount: z.number().int().positive('idToAccount must be a positive integer'),
  amount: movementAmount,
  transferDate: pastMoment('transferDate'),
  description: z.string({ required_error: 'description is required' }).trim().max(100, 'description cannot exceed 100 characters')
}).refine((transfer) => transfer.idFromAccount !== transfer.idToAccount, { message: 'the accounts of a transfer must be different' })
