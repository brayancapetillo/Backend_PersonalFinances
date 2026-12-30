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
import { conceptUseDTO } from '@application/dtos/TransactionPF/conceptUse.dto'
import { createTransactionPFDTO } from '@application/dtos/TransactionPF/createTransactionPF.dto'
import { importLineDTO, importTransactionsDTO } from '@application/dtos/TransactionPF/importTransactions.dto'
import { renameConceptDTO } from '@application/dtos/TransactionPF/renameConcept.dto'
import { transactionFiltersDTO } from '@application/dtos/TransactionPF/transactionList.dto'

// -Prisma's imports
import { Prisma, PrismaClient, transactionPF as prismaTransaction } from '@prisma/client'

// -Constant's import
import { INCOME_CATEGORY_TYPE, isIncomeCategoryType } from '@shared/constants/finance/categoryType'

// -Mapper's import
import { toDomainTransactionPF } from '@infrastructure/mappers/transactionPF/transactionPFMapper'

// -Utility's import
import { conceptKey } from '@shared/utils/text/conceptKey'

// -Balance's import
import { applyToBalances, changeOf, undo, WITH_CATEGORY_TYPE } from '@infrastructure/repositories/prisma/account/accountBalance'
import { NOON_OFFSET } from '@shared/constants/finance/schedule'

/** Rows of each insert: SQL Server takes 2100 values at most. */
const BATCH_SIZE: number = 200

/** Identifiers of each update, below the same limit. */
const IDS_SIZE: number = 1000

/** Time a whole statement, or a whole concept, has to be stored. */
const IMPORT_TIMEOUT: number = 20000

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
          concept: transactionPF.concept,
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
   * Stores the lines of a statement and moves the balance once, by the sum.
   *
   * @param {importTransactionsDTO} statement - Lines to store.
   * @returns {Promise<number>} How many were stored.
   */
  public async createMany (statement: importTransactionsDTO): Promise<number> {
    const { idAccount, idTransactionType, movesBalance, lines } = statement

    return await this.prisma.$transaction(async (client: Prisma.TransactionClient): Promise<number> => {
      const categories = await client.category.findMany({
        where: { id: { in: lines.map((line: importLineDTO) => line.idCategory) } },
        include: { categoryType: true }
      })
      const incomes: Set<number> = new Set(categories.filter((category) => isIncomeCategoryType(category.categoryType.name)).map((category) => category.id))

      for (let start = 0; start < lines.length; start += BATCH_SIZE) {
        await client.transactionPF.createMany({
          data: lines.slice(start, start + BATCH_SIZE).map((line: importLineDTO) => ({
            idAccount,
            idTransactionType,
            movesBalance,
            idCategory: line.idCategory,
            amount: line.amount,
            concept: line.concept,
            description: line.description,
            thirdParties: false,
            transactionDate: new Date(Date.parse(`${line.day}T00:00:00.000Z`) + NOON_OFFSET)
          }))
        })
      }

      if (movesBalance) {
        await applyToBalances(client, lines.map((line: importLineDTO) => ({
          idAccount,
          delta: new Prisma.Decimal(incomes.has(line.idCategory) ? line.amount : -line.amount)
        })))
      }

      return lines.length
    }, { timeout: IMPORT_TIMEOUT })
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
          concept: changes.concept,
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
        account: { include: { bank: true, accountType: true } },
        installmentPlan: { select: { months: true } },
        // The photo itself is heavy: here it is enough to know there is one
        receipt: { select: { idTransaction: true } }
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
   * How many times each concept was used, one row for each way of writing it.
   *
   * @param {number} idUser - Owner of the accounts.
   * @returns {Promise<conceptUseDTO[]>}
   */
  public async getConcepts (idUser: number): Promise<conceptUseDTO[]> {
    const groups = await this.prisma.transactionPF.groupBy({
      by: ['idCategory', 'concept'],
      where: { account: { idUser }, NOT: { concept: '' } },
      _count: { _all: true },
      _max: { transactionDate: true }
    })

    return groups.map(({ idCategory, concept, _count, _max }) => ({
      idCategory,
      concept,
      uses: _count._all,
      lastUsed: _max.transactionDate ?? new Date(0)
    }))
  }

  /**
   * Gives one name to several concepts of a category. The scheduled movements
   * and the purchases in installments that carry them change too: the next
   * time they are registered they would bring the old name back.
   *
   * @param {number} idUser - Owner of the accounts.
   * @param {renameConceptDTO} change - The concepts and their new name.
   * @returns {Promise<number>} How many transactions have the new name.
   */
  public async renameConcept (idUser: number, change: renameConceptDTO): Promise<number> {
    const { idCategory, concept } = change
    const keys: Set<string> = new Set([...change.concepts, concept].map(conceptKey))
    const where = { idCategory, account: { idUser } }

    return await this.prisma.$transaction(async (client: Prisma.TransactionClient): Promise<number> => {
      // Compared here and not in the query: the database tells the accents apart
      const transactions = await client.transactionPF.findMany({ where: { ...where, NOT: { concept: '' } }, select: { id: true, concept: true } })
      const ids: number[] = transactions.filter((item) => keys.has(conceptKey(item.concept))).map((item) => item.id)
      for (let start = 0; start < ids.length; start += IDS_SIZE) {
        await client.transactionPF.updateMany({ where: { id: { in: ids.slice(start, start + IDS_SIZE) } }, data: { concept } })
      }

      const jobs = await client.scheduledJob.findMany({ where, select: { id: true, name: true } })
      for (const { id } of jobs.filter((job) => keys.has(conceptKey(job.name)))) {
        await client.scheduledJob.update({ where: { id }, data: { name: concept } })
      }

      const plans = await client.installmentPlan.findMany({ where, select: { id: true, description: true } })
      for (const { id } of plans.filter((plan) => keys.has(conceptKey(plan.description)))) {
        await client.installmentPlan.update({ where: { id }, data: { description: concept } })
      }

      return ids.length
    }, { timeout: IMPORT_TIMEOUT })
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
