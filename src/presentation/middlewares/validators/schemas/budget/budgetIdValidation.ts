import { ZodSchema } from 'zod'
import { budgetSchema } from './budgetValidation'

export const budgetIdSchema: ZodSchema = budgetSchema.pick({ id: true })
