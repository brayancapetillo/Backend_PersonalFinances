/**
 * @file getTransactionsPFUseCase.ts
 * @description Lists the transactions of a user, flattened for display.
 * @module UseCases/TransactionPF
 */

// -Entity's import
import { TransactionPF } from '@domain/entities/transactionPF.entity'

// -DTO's import
import { transactionFiltersDTO, transactionListItemDTO } from '@application/dtos/TransactionPF/transactionList.dto'

// -Repository's import
import { TransactionPFPrismaRepository } from '@infrastructure/repositories/prisma/transactionPF/transactionPFPrismaRepository'

// -Constant's import
import { isIncomeCategoryType } from '@shared/constants/finance/categoryType'

/**
 * @class GetTransactionsPFUseCase
 * @description Use case for listing the transactions of a user.
 */
export class GetTransactionsPFUseCase {
  constructor (private readonly TransactionPFRepository: TransactionPFPrismaRepository) {}

  /**
   * Returns the user's transactions as rows ready to render.
   *
   * @param {number} idUser - Owner of the accounts.
   * @param {transactionFiltersDTO} filters - Date range, size and order.
   * @returns {Promise<transactionListItemDTO[]>}
   */
  public async execute (idUser: number, filters: transactionFiltersDTO): Promise<transactionListItemDTO[]> {
    const transactions: TransactionPF[] = await this.TransactionPFRepository.findByUser(idUser, filters)

    return transactions.map((transaction: TransactionPF) => this.toListItem(transaction))
  }

  /**
   * Flattens a transaction and its relations into a single row.
   *
   * Names fall back to an em dash rather than an empty string so a missing
   * relation is visible in the UI instead of looking like a blank cell.
   *
   * @param {TransactionPF} transaction - Transaction with its relations loaded.
   * @returns {transactionListItemDTO}
   */
  private toListItem (transaction: TransactionPF): transactionListItemDTO {
    const categoryTypeName: string = transaction.category?.categoryType?.name ?? ''

    return {
      id: transaction.id,
      amount: transaction.amount,
      transactionDate: transaction.transactionDate,
      concept: transaction.concept,
      description: transaction.description,
      idTransactionType: transaction.idTransactionType,
      thirdParties: transaction.thirdParties,
      createdAt: transaction.createdAt,
      idCategory: transaction.idCategory,
      categoryName: transaction.category?.name ?? '—',
      isOwnCategory: transaction.category?.isOwn ?? false,
      idCategoryType: transaction.category?.idCategoryType ?? 0,
      categoryTypeName: categoryTypeName !== '' ? categoryTypeName : '—',
      isIncome: isIncomeCategoryType(transaction.category?.categoryType?.name),
      movesBalance: transaction.movesBalance,
      installment: transaction.installment !== null ? { number: transaction.installment.number, months: transaction.installment.months ?? 0 } : null,
      hasReceipt: transaction.hasReceipt,
      idAccount: transaction.idAccount,
      accountName: transaction.account?.name ?? '—',
      bankName: transaction.account?.bank?.name ?? '—'
    }
  }
}
