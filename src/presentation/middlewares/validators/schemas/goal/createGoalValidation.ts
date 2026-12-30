import { goalSchema } from './goalValidation'

/** `currentAmount` is optional: a goal normally starts empty. */
export const createGoalSchema = goalSchema
  .pick({ name: true, targetAmount: true, targetDate: true })
  .extend({ currentAmount: goalSchema.shape.currentAmount.optional(), idAccount: goalSchema.shape.idAccount.optional() })
