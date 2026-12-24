/**
 * @file transactionPFPrismaRepository.ts
 * @description Prisma implementation of the transaction repository.
 * @module Repositories/TransactionPF
 */

// -Interface's import
import { categorySpend, ItransactionPFRepository } from '@domain/interfaces/transactionPFRepository'

// -Entity's import
import { TransactionPF } from '@domain/entities/transactionPF.entity'

// -DTO's import
import { transactionFiltersDTO } from '@application/dtos/TransactionPF/transactionList.dto'

// -Prisma's imports
import { PrismaClient, transactionPF as prismaTransaction } from '@prisma/client'

// -Constant's import
import { INCOME_CATEGORY_TYPE } from '@shared/constants/finance/categoryType'

// -Mapper's import
import { toDomainTransactionPF } from '@infrastructure/mappers/transactionPF/transactionPFMapper'

/**
 * @class TransactionPFPrismaRepository
 * @description Prisma backed implementation of ItransactionPFRepository.
 */
export class TransactionPFPrismaRepository implements ItransactionPFRepository {
  private readonly prisma: PrismaClient

  constructor (prisma: PrismaClient) {
    this.prisma = prisma
  }

  /**
   * Persists a new transaction.
   *
   * @param {TransactionPF} transactionPF - The transaction to store.
   * @returns {Promise<TransactionPF>} The stored transaction.
   */
  public async create (transactionPF: TransactionPF): Promise<TransactionPF> {
    const transaction: prismaTransaction | null = await this.prisma.transactionPF.create(
      {
        data: {
          idCategory: transactionPF.idCategory,
          idAccount: transactionPF.idAccount,
          amount: transactionPF.amount,
          transactionDate: transactionPF.transactionDate,
          description: transactionPF.description,
          createdAt: transactionPF.createdAt,
          idTransactionType: transactionPF.idTransactionType,
          thirdParties: transactionPF.thirdParties
        }
      }
    )

    return toDomainTransactionPF(transaction)
  }

  /**
   * Transactions of every account the user owns, within an optional date
   * range.
   *
   * Ownership is enforced in the query itself (`account.idUser`) rather than
   * filtered afterwards, so a transaction belonging to somebody else can never
   * reach the caller.
   *
   * @param {number} idUser - Owner of the accounts.
   * @param {transactionFiltersDTO} filters - Date range, size and order.
   * @returns {Promise<TransactionPF[]>} The matching transactions.
   */
  public async findByUser (idUser: number, filters: transactionFiltersDTO): Promise<TransactionPF[]> {
    const transactionDate: { gte?: Date, lte?: Date } = {}
    if (filters.from !== undefined) transactionDate.gte = filters.from
    if (filters.to !== undefined) transactionDate.lte = filters.to

    const transactions = await this.prisma.transactionPF.findMany({
      where: {
        account: { idUser },
        ...(Object.keys(transactionDate).length > 0 ? { transactionDate } : {})
      },
      include: {
        category: { include: { categoryType: true } },
        account: { include: { bank: true, accountType: true } }
      },
      orderBy: { transactionDate: filters.order },
      ...(filters.limit !== undefined ? { take: filters.limit } : {})
    })

    return transactions.map((transaction) => toDomainTransactionPF(transaction))
  }

  /**
   * Expense totals per category over a window, for the accounts the user owns.
   *
   * The rows are added up here rather than with a `groupBy` so the query stays
   * a plain read: a budget period holds at most a few hundred movements, and
   * the aggregate is cheaper to keep correct than to optimise.
   *
   * @param {number} idUser - Owner of the accounts.
   * @param {Date} from - Start of the window.
   * @param {Date} to - End of the window.
   * @returns {Promise<categorySpend[]>} One row per category that had spending.
   */
  public async sumExpensesByCategory (idUser: number, from: Date, to: Date): Promise<categorySpend[]> {
    const transactions = await this.prisma.transactionPF.findMany({
      where: {
        account: { idUser },
        transactionDate: { gte: from, lte: to },
        category: { categoryType: { name: { not: INCOME_CATEGORY_TYPE } } }
      },
      select: { idCategory: true, amount: true }
    })

    const totals = new Map<number, number>()

    for (const transaction of transactions) {
      const current: number = totals.get(transaction.idCategory) ?? 0
      totals.set(transaction.idCategory, current + transaction.amount.toNumber())
    }

    return Array.from(totals.entries()).map(([idCategory, total]: [number, number]) => ({ idCategory, total }))
  }
}
