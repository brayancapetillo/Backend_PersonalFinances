/**
 * @file importTransactions.dto.ts
 * @description What travels when the user brings a bank statement.
 * @module DTO/TransactionPF
 */

/** A line of a statement. The amount carries the sign: what left the account is negative. */
export interface statementLineDTO {
  /** Calendar day, as `yyyy-MM-dd`. */
  day: string
  amount: number
  description: string
}

/** What is known about a line before importing it. */
export interface statementHintDTO {
  /** Whether the account already has a movement like it. */
  isDuplicate: boolean
  /** Category the user gave to the same description before. */
  idCategory: number | null
  /** Concept it had then; empty when it had none. */
  concept: string
}

/** A line the user confirmed. The category says whether it adds or takes money. */
export interface importLineDTO {
  day: string
  amount: number
  description: string
  concept: string
  idCategory: number
}

export interface importTransactionsDTO {
  idAccount: number
  idTransactionType: number
  /** False when the balance of the account already has them. */
  movesBalance: boolean
  lines: importLineDTO[]
}
