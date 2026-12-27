/**
 * @file budget.dto.ts
 * @description Data contracts of the budget module.
 * @module DTOs/Budget
 */

// -Entity's import
import { Budget } from '@domain/entities/budget.entity'

/** Body accepted by `POST /budget`. The user comes from the access token. */
export type createBudgetDTO = Omit<Budget, 'id' | 'createdAt' | 'category'>

/** Body accepted by `PUT /budget/:id`. Every field is optional. */
export interface updateBudgetDTO {
  amount?: number
  startDate?: Date
  endDate?: Date
}

/** Query string accepted by `GET /budget`. */
export interface budgetFiltersDTO {
  from?: string
  to?: string
}

/**
 * One budget with what has been charged against it.
 *
 * `spent` is resolved here rather than on the client: the client would
 * otherwise need every transaction of the period just to add them up.
 */
export interface budgetListItemDTO {
  id: number
  idCategory: number
  categoryName: string
  /** True when the user created the category, so its name is not to be translated */
  isOwnCategory: boolean
  /** Its type, which is what gives it a colour on the screens */
  idCategoryType: number
  amount: number
  spent: number
  startDate: Date
  endDate: Date
}

/**
 * A category with spending in the period and no budget covering it.
 *
 * `suggested` is the average monthly spend of the preceding months, so the
 * client can offer an amount instead of asking the user to invent one.
 */
export interface unbudgetedCategoryDTO {
  idCategory: number
  categoryName: string
  /** True when the user created the category, so its name is not to be translated */
  isOwnCategory: boolean
  /** Its type, which is what gives it a colour on the screens */
  idCategoryType: number
  spent: number
  suggested: number
}

/** Everything the budgets screen needs for one period. */
export interface budgetOverviewDTO {
  budgets: budgetListItemDTO[]
  unbudgeted: unbudgetedCategoryDTO[]
}
