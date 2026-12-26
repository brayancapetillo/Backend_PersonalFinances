/**
 * @file transactionPFPrismaRepository.ts
 * @description Prisma implementation of the transaction repository.
 * @module Repositories/TransactionPF
 */

// -Interface's import
import { categorySpend, ItransactionPFRepository } from '@domain/interfaces/transactionPFRepository'

// -Entity's import
import { TransactionPF } from '@domain/entities/transactionPF.entity'

// -DTO's imports
import { createTransactionPFDTO } from '@application/dtos/TransactionPF/createTransactionPF.dto'
import { transactionFiltersDTO } from '@application/dtos/TransactionPF/transactionList.dto'

// -Prisma's imports
import { Prisma, PrismaClient, transactionPF as prismaTransaction } from '@prisma/client'

// -Constant's import
import { INCOME_CATEGORY_TYPE } from '@shared/constants/finance/categoryType'

// -Mapper's import
import { toDomainTransactionPF } from '@infrastructure/mappers/transactionPF/transactionPFMapper'

// -Balance's import
import { applyToBalances, changeOf, undo, WITH_CATEGORY_TYPE } from '@infrastructure/repositories/prisma/account/accountBalance'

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
   * Persists a new transaction and moves the balance of its account.
   *
   * @param {TransactionPF} transactionPF - The transaction to store.
   * @returns {Promise<TransactionPF>} The stored transaction.
   */
  public async create (transactionPF: TransactionPF): Promise<TransactionPF> {
    return await this.prisma.$transaction(async (client: Prisma.TransactionClient): Promise<TransactionPF> => {
      const transaction = await client.transactionPF.create({
        data: {
          idCategory: transactionPF.idCategory,
          idAccount: transactionPF.idAccount,
          amount: transactionPF.amount,
          transactionDate: transactionPF.transactionDate,
          description: transactionPF.description,
          createdAt: transactionPF.createdAt,
          idTransactionType: transactionPF.idTransactionType,
          thirdParties: transactionPF.thirdParties,
          movesBalance: true
        },
        include: WITH_CATEGORY_TYPE
      })

      await applyToBalances(client, [changeOf(transaction)])

      return toDomainTransactionPF(transaction)
    })
  }

  /**
   * Finds a transaction by its identifier, with the account that owns it.
   *
   * @param {number} id - Identifier of the transaction.
   * @returns {Promise<TransactionPF | null>} The transaction, or null when it does not exist.
   */
  public async findById (id: number): Promise<TransactionPF | null> {
    const transaction = await this.prisma.transactionPF.findUnique({ where: { id }, include: { account: true } })

    return transaction !== null ? toDomainTransactionPF(transaction) : null
  }

  /**
   * Replaces a transaction. What the old version did to its account is taken
   * back and what the new one does is applied, so moving it to another account
   * or category corrects every balance involved.
   *
   * @param {number} id - Identifier of the transaction.
   * @param {createTransactionPFDTO} changes - The new values.
   * @returns {Promise<TransactionPF | null>} Null when it was changed or removed meanwhile.
   */
  public async update (id: number, changes: createTransactionPFDTO): Promise<TransactionPF | null> {
    return await this.prisma.$transaction(async (client: Prisma.TransactionClient): Promise<TransactionPF | null> => {
      const previous = await client.transactionPF.findUnique({ where: { id }, include: WITH_CATEGORY_TYPE })
      if (previous === null) return null

      const { count } = await client.transactionPF.updateMany({
        where: this.unchanged(previous),
        data: {
          idCategory: changes.idCategory,
          idAccount: changes.idAccount,
          amount: changes.amount,
          transactionDate: changes.transactionDate,
          description: changes.description,
          idTransactionType: changes.idTransactionType,
          thirdParties: changes.thirdParties
        }
      })
      if (count === 0) return null

      const updated = await client.transactionPF.findUniqueOrThrow({ where: { id }, include: WITH_CATEGORY_TYPE })
      if (previous.movesBalance) await applyToBalances(client, [undo(changeOf(previous)), changeOf(updated)])

      return toDomainTransactionPF(updated)
    })
  }

  /**
   * Removes a transaction and gives its account back what it moved.
   *
   * @param {number} id - Identifier of the transaction.
   * @returns {Promise<boolean>} False when it was changed or removed meanwhile.
   */
  public async delete (id: number): Promise<boolean> {
    return await this.prisma.$transaction(async (client: Prisma.TransactionClient): Promise<boolean> => {
      const previous = await client.transactionPF.findUnique({ where: { id }, include: WITH_CATEGORY_TYPE })
      if (previous === null) return false

      const { count } = await client.transactionPF.deleteMany({ where: this.unchanged(previous) })
      if (count === 0) return false

      if (previous.movesBalance) await applyToBalances(client, [undo(changeOf(previous))])

      return true
    })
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

  /**
   * Finds a transaction only while it is still the one that was read. Without
   * this, two windows saving at once would both take back the same amount.
   *
   * @private
   * @param {prismaTransaction} transaction - Transaction as it was read.
   * @returns {Prisma.transactionPFWhereInput}
   */
  private unchanged (transaction: prismaTransaction): Prisma.transactionPFWhereInput {
    return {
      id: transaction.id,
      idAccount: transaction.idAccount,
      idCategory: transaction.idCategory,
      amount: transaction.amount
    }
  }
}
