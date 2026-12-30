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

// -DTO's imports
import { conceptUseDTO } from '@application/dtos/TransactionPF/conceptUse.dto'
import { createTransactionPFDTO } from '@application/dtos/TransactionPF/createTransactionPF.dto'
import { importTransactionsDTO } from '@application/dtos/TransactionPF/importTransactions.dto'
import { renameConceptDTO } from '@application/dtos/TransactionPF/renameConcept.dto'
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
  /** Stores a transaction and moves the balance of its account. */
  create: (transactionPF: TransactionPF) => Promise<TransactionPF>
  /** Stores the lines of a statement, all of them or none, and says how many. */
  createMany: (statement: importTransactionsDTO) => Promise<number>
  /** A transaction with its account, or null when it does not exist. */
  findById: (id: number) => Promise<TransactionPF | null>
  /** Replaces a transaction and corrects the balances; null when somebody else changed it first. */
  update: (id: number, changes: createTransactionPFDTO) => Promise<TransactionPF | null>
  /** Removes a transaction and gives its balance back; false when somebody else changed it first. */
  delete: (id: number) => Promise<boolean>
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
  /** How many times the user used each concept, one row for each way of writing it. */
  getConcepts: (idUser: number) => Promise<conceptUseDTO[]>
  /** Gives one name to several concepts of a category, and says how many transactions have it now. */
  renameConcept: (idUser: number, change: renameConceptDTO) => Promise<number>
}
