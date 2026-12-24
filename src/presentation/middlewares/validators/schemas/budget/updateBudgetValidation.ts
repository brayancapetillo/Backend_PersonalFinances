import { budgetSchema } from './budgetValidation'

/**
 * Every field is optional, but at least one has to be present: an empty body
 * would otherwise answer with a success that changed nothing.
 */
export const updateBudgetSchema = budgetSchema
  .pick({ amount: true, startDate: true, endDate: true })
  .partial()
  .refine((body) => Object.keys(body).length > 0, { message: 'at least one field must be provided' })
