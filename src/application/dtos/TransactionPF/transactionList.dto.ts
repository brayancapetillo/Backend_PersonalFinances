/**
 * @file transactionList.dto.ts
 * @description Read models for listing transactions. The list item is already
 * flattened so a client can render a row without resolving relations itself.
 * @module DTO/TransactionPF
 */

/** Filters accepted by the transaction listing. */
export interface transactionFiltersDTO {
  /** Inclusive lower bound of transactionDate. */
  from?: Date
  /** Inclusive upper bound of transactionDate. */
  to?: Date
  /** Maximum number of rows to return. */
  limit?: number
  /** Order by transactionDate. */
  order: 'asc' | 'desc'
}

/** One row of the transaction list. */
export interface transactionListItemDTO {
  id: number
  amount: number
  transactionDate: Date
  /** What it was spent on; empty when nobody said. */
  concept: string
  /** Free note. */
  description: string
  idTransactionType: number
  thirdParties: boolean
  createdAt: Date
  idCategory: number
  categoryName: string
  /** True when the user created the category, so its name is not to be translated */
  isOwnCategory: boolean
  idCategoryType: number
  categoryTypeName: string
  /**
   * Whether the transaction adds money. Derived from the category type, which
   * is the only signal the model has: `transactionType` is seeded as
   * required / optional / not required and says nothing about direction.
   */
  isIncome: boolean
  /** Whether it counts in the balance of its account. */
  movesBalance: boolean
  /** Which payment it is, for the ones of a purchase in installments. */
  installment: { number: number, months: number } | null
  /** Whether it has the photo of its receipt. */
  hasReceipt: boolean
  idAccount: number
  accountName: string
  bankName: string
}
