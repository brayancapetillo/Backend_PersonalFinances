import { z } from 'zod'
import { accountSchema } from './accountValidation'

export const updateAccountSchema = accountSchema.pick({
  name: true,
  idBank: true,
  idAccountType: true,
  balance: true,
  accountNumber: true,
  creditUsed: true,
  creditLimit: true,
  cutOffDate: true,
  paymentDueDate: true
}).extend({ isArchived: z.boolean() }).partial()
