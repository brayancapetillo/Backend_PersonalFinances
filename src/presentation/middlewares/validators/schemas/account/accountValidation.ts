import { z } from 'zod'

export const accountSchema = z.object({
  id: z.number().int().positive('id must be a positive integer'),
  idUser: z.number().int().positive('idUser must be a positive integer'),
  name: z.string().nonempty('name cannot be empty').min(3, 'name must be at least 3 characters long'),
  idBank: z.number().int().positive('idBank must be a positive integer'),
  idAccountType: z.number().int().positive('idAccountType must be a positive integer'),
  balance: z.number().nonnegative('balance cannot be negative'),
  accountNumber: z.string().regex(/^\d+$/, { message: 'The card number must contain only digits' }).min(16, 'accountNumber must be at least 16 characters long').max(20, 'accountNumber must be at most 20 characters long').nullable().optional(),
  creditUsed: z.number().nonnegative('creditUsed cannot be negative').nullable().optional(),
  creditLimit: z.number().positive('creditLimit must be a positive decimal').nullable().optional(),
  cutOffDate: z.string({ required_error: 'cutOffDate is required' }).nonempty('cutOffDate cannot be empty').refine((val) => !isNaN(Date.parse(val)), { message: 'cutOffDate must be a valid date' }).nullable().optional(),
  paymentDueDate: z.string({ required_error: 'paymentDueDate is required' }).nonempty('paymentDueDate cannot be empty').refine((val) => !isNaN(Date.parse(val)), { message: 'paymentDueDate must be a valid date' }).nullable().optional()
})

export const accountParamsSchema = z.object({
  id: z.string().regex(/^\d+$/, 'id must be a number').refine((val) => parseInt(val, 10) > 0, { message: 'id must be a positive number' }),
  idUser: z.string().regex(/^\d+$/, 'id must be a number').refine((val) => parseInt(val, 10) > 0, { message: 'id must be a positive number' })
})
