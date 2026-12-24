/**
 * @file transactionPFRepository.ts
 * @description This interface defines the contract for transaction repository
 * operations. It includes persisting a transaction and reading the ones that
 * belong to a user.
 *
 * @module Repositories/TransactionPF
 */

// -Entity's import
import { TransactionPF } from '@domain/entities/transactionPF.entity'

// -DTO's import
import { transactionFiltersDTO } from '@application/dtos/TransactionPF/transactionList.dto'

/**
 * @interface categorySpend
 * @description Total charged to one category over a window.
 */
export interface categorySpend {
  idCategory: number
  total: number
}

/**
 * @interface ItransactionPFRepository
 * @description Defines the methods required for the transaction repository.
 */
export interface ItransactionPFRepository {
  create: (transactionPF: TransactionPF) => Promise<TransactionPF>
  /**
   * Transactions belonging to a user, through the accounts they own, with the
   * category, its type and the account's bank resolved.
   */
  findByUser: (idUser: number, filters: transactionFiltersDTO) => Promise<TransactionPF[]>
  /**
   * Expense totals per category over a window, for the accounts the user
   * owns. Income categories are left out: a budget caps spending, so counting
   * a salary against one would make the figure meaningless.
   */
  sumExpensesByCategory: (idUser: number, from: Date, to: Date) => Promise<categorySpend[]>
}
