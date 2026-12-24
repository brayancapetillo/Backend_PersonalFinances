import { budgetSchema } from './budgetValidation'

export const createBudgetSchema = budgetSchema.pick({
  idCategory: true,
  amount: true,
  startDate: true,
  endDate: true
})
