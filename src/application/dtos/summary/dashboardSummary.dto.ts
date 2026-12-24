/**
 * @file dashboardSummary.dto.ts
 * @description Read model behind the dashboard: income and expense totals for
 * a period, the breakdown by category, and the monthly flow series.
 * @module DTO/Summary
 */

/** Totals for the selected period, with the previous one for comparison. */
export interface periodTotalsDTO {
  income: number
  expense: number
  /** income - expense */
  net: number
  previousIncome: number
  previousExpense: number
}

/** Expense accumulated by a category within the period. */
export interface categoryExpenseDTO {
  idCategory: number
  name: string
  amount: number
}

/** One month of the income versus expense series. */
export interface monthlyFlowPointDTO {
  /**
   * Month as YYYY-MM. Deliberately not a formatted label: the client knows the
   * user's locale, the API does not, and this screen is meant to be
   * multilingual.
   */
  month: string
  income: number
  expense: number
}

/** Everything the dashboard needs that cannot be derived from the accounts. */
export interface dashboardSummaryDTO {
  totals: periodTotalsDTO
  byCategory: categoryExpenseDTO[]
  flow: monthlyFlowPointDTO[]
}
