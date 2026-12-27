/**
 * @file getSummaryUseCase.ts
 * @description Builds the dashboard summary: totals for a period, the same
 * totals for the period before it, the breakdown by category and the monthly
 * income versus expense series.
 * @module UseCases/Summary
 */

// -Entity's import
import { TransactionPF } from '@domain/entities/transactionPF.entity'

// -DTO's imports
import { categoryExpenseDTO, dashboardSummaryDTO, monthlyFlowPointDTO, periodTotalsDTO } from '@application/dtos/summary/dashboardSummary.dto'

// -Repository's import
import { TransactionPFPrismaRepository } from '@infrastructure/repositories/prisma/transactionPF/transactionPFPrismaRepository'

// -Constant's import
import { isIncomeCategoryType } from '@shared/constants/finance/categoryType'

/** Months shown in the flow chart, including the selected one. */
const FLOW_MONTHS: number = 6

/**
 * @class GetSummaryUseCase
 * @description Use case that assembles the dashboard summary for a period.
 */
export class GetSummaryUseCase {
  constructor (private readonly TransactionPFRepository: TransactionPFPrismaRepository) {}

  /**
   * Everything the dashboard needs for a period.
   *
   * One query covers the whole window the screen can show: the flow chart
   * reaches furthest back, and both the selected period and the one before it
   * fall inside it. Reading once and bucketing in memory keeps this to a
   * single round trip, which matters more than micro optimising the sums for
   * the volumes a personal budget produces.
   *
   * @param {number} idUser - Owner of the accounts.
   * @param {Date} from - First moment of the selected period.
   * @param {Date} to - Last moment of the selected period.
   * @returns {Promise<dashboardSummaryDTO>}
   */
  public async execute (idUser: number, from: Date, to: Date): Promise<dashboardSummaryDTO> {
    const previousFrom: Date = this.startOfMonth(from, -1)
    const previousTo: Date = this.endOfMonth(previousFrom)
    const windowStart: Date = this.startOfMonth(from, -(FLOW_MONTHS - 1))

    // the window must also cover the previous period, which it does whenever
    // the chart shows more than one month, but be explicit about it
    const queryStart: Date = windowStart < previousFrom ? windowStart : previousFrom

    const transactions: TransactionPF[] = await this.TransactionPFRepository.findByUser(idUser, { from: queryStart, to, order: 'asc' })

    const current: TransactionPF[] = transactions.filter((item: TransactionPF) => this.isWithin(item, from, to))
    const previous: TransactionPF[] = transactions.filter((item: TransactionPF) => this.isWithin(item, previousFrom, previousTo))

    const income: number = this.sum(current, true)
    const expense: number = this.sum(current, false)

    const totals: periodTotalsDTO = {
      income,
      expense,
      net: this.round(income - expense),
      previousIncome: this.sum(previous, true),
      previousExpense: this.sum(previous, false)
    }

    return {
      totals,
      byCategory: this.groupByCategory(current),
      flow: this.buildFlow(transactions, from)
    }
  }

  /**
   * Adds up either the income or the expense side of a set of transactions.
   *
   * @param {TransactionPF[]} transactions - Transactions to add up.
   * @param {boolean} income - True to sum income, false to sum expense.
   * @returns {number}
   */
  private sum (transactions: TransactionPF[], income: boolean): number {
    return this.round(
      transactions
        .filter((item: TransactionPF) => isIncomeCategoryType(item.category?.categoryType?.name) === income)
        .reduce((total: number, item: TransactionPF) => total + item.amount, 0)
    )
  }

  /**
   * Expense per category, largest first. Income is left out: the block exists
   * to answer where the money went.
   *
   * @param {TransactionPF[]} transactions - Transactions of the period.
   * @returns {categoryExpenseDTO[]}
   */
  private groupByCategory (transactions: TransactionPF[]): categoryExpenseDTO[] {
    const totals = new Map<number, categoryExpenseDTO>()

    for (const item of transactions) {
      if (isIncomeCategoryType(item.category?.categoryType?.name)) continue

      const existing: categoryExpenseDTO | undefined = totals.get(item.idCategory)

      if (existing !== undefined) {
        existing.amount += item.amount
        continue
      }

      totals.set(item.idCategory, {
        idCategory: item.idCategory,
        name: item.category?.name ?? '—',
        isOwnCategory: item.category?.isOwn ?? false,
        idCategoryType: item.category?.idCategoryType ?? 0,
        amount: item.amount
      })
    }

    return Array.from(totals.values())
      .map((entry: categoryExpenseDTO) => ({ ...entry, amount: this.round(entry.amount) }))
      .sort((first: categoryExpenseDTO, second: categoryExpenseDTO) => second.amount - first.amount)
  }

  /**
   * Income and expense per month for the chart, oldest first. Months with no
   * movement are returned at zero so the series has no gaps.
   *
   * @param {TransactionPF[]} transactions - Transactions across the window.
   * @param {Date} from - First moment of the selected period.
   * @returns {monthlyFlowPointDTO[]}
   */
  private buildFlow (transactions: TransactionPF[], from: Date): monthlyFlowPointDTO[] {
    const points = new Map<string, monthlyFlowPointDTO>()

    for (let offset = FLOW_MONTHS - 1; offset >= 0; offset--) {
      const month: string = this.monthKey(this.startOfMonth(from, -offset))
      points.set(month, { month, income: 0, expense: 0 })
    }

    for (const item of transactions) {
      const point: monthlyFlowPointDTO | undefined = points.get(this.monthKey(item.transactionDate))
      if (point === undefined) continue

      if (isIncomeCategoryType(item.category?.categoryType?.name)) {
        point.income += item.amount
        continue
      }

      point.expense += item.amount
    }

    return Array.from(points.values()).map((point: monthlyFlowPointDTO) => ({
      month: point.month,
      income: this.round(point.income),
      expense: this.round(point.expense)
    }))
  }

  /**
   * Whether a transaction falls inside a range, bounds included.
   *
   * @param {TransactionPF} transaction - Transaction to test.
   * @param {Date} from - Start of the range.
   * @param {Date} to - End of the range.
   * @returns {boolean}
   */
  private isWithin (transaction: TransactionPF, from: Date, to: Date): boolean {
    const moment: number = transaction.transactionDate.getTime()

    return moment >= from.getTime() && moment <= to.getTime()
  }

  /**
   * First moment of a month, optionally shifted by a number of months.
   *
   * @param {Date} reference - Any date inside the reference month.
   * @param {number} monthOffset - Months to add; negative goes back.
   * @returns {Date}
   */
  private startOfMonth (reference: Date, monthOffset: number = 0): Date {
    return new Date(reference.getFullYear(), reference.getMonth() + monthOffset, 1, 0, 0, 0, 0)
  }

  /**
   * Last moment of the month a date belongs to.
   *
   * @param {Date} reference - Any date inside the month.
   * @returns {Date}
   */
  private endOfMonth (reference: Date): Date {
    return new Date(reference.getFullYear(), reference.getMonth() + 1, 0, 23, 59, 59, 999)
  }

  /**
   * YYYY-MM key for a date, used to bucket the flow series.
   *
   * @param {Date} date - Date to key.
   * @returns {string}
   */
  private monthKey (date: Date): string {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
  }

  /**
   * Rounds to two decimals. Amounts are decimals in the database; adding them
   * as floats leaves trailing noise that would surface in the UI.
   *
   * @param {number} value - Value to round.
   * @returns {number}
   */
  private round (value: number): number {
    return Math.round(value * 100) / 100
  }
}
