/**
 * @file sendNoticesUseCase.ts
 * @description Tells the users what needs their attention, without the application open.
 * @module UseCases/Push
 */

// -Entity's imports
import { Account } from '@domain/entities/account.entity'
import { Budget } from '@domain/entities/budget.entity'
import { PushSubscription } from '@domain/entities/pushSubscription.entity'
import { ScheduledJob } from '@domain/entities/scheduledJob.entity'
import { categorySpend } from '@domain/interfaces/transactionPFRepository'

// -Service's import
import { textsIn } from '@application/services/push/noticeTexts'

// -Repository's imports
import { BudgetPrismaRepository } from '@infrastructure/repositories/prisma/budget/budgetPrismaRepository'
import { PushPrismaRepository } from '@infrastructure/repositories/prisma/push/pushPrismaRepository'
import { ScheduledJobPrismaRepository } from '@infrastructure/repositories/prisma/scheduledJob/scheduledJobPrismaRepository'
import { TransactionPFPrismaRepository } from '@infrastructure/repositories/prisma/transactionPF/transactionPFPrismaRepository'
import { UserPFPrismaRepository } from '@infrastructure/repositories/prisma/userPF/userPFPrismaRepository'

// -Infrastructure service's import
import { pushNotice, pushResult, PushService } from '@infrastructure/services/push/push.service'

// -Constant's imports
import { isCreditAccountType } from '@shared/constants/finance/accountType'
import { isIncomeCategoryType } from '@shared/constants/finance/categoryType'
import { SCHEDULE_TIME_ZONE } from '@shared/constants/finance/schedule'

// -Utility's import
import { nextMonthly, toDayString, today } from '@shared/utils/schedule/schedule'

/** Hours of the day the notices can arrive, so nobody is woken up. */
const FIRST_HOUR: number = 8
const LAST_HOUR: number = 21

/** Days before a payment that are worth a notice. */
const DUE_DAYS: readonly number[] = [3, 1, 0]

/** Share of a budget that is worth a notice, the same the screen warns at. */
const WARNING_SHARE: number = 0.8

/** Midnight in Mexico City, in milliseconds from midnight UTC. */
const MIDNIGHT_OFFSET: number = 6 * 60 * 60 * 1000

const MS_PER_DAY: number = 86400000

/** A notice before it is written in the language of each browser. */
interface pendingNotice {
  /** Identifies it, so it is sent once. */
  key: string
  write: (subscription: PushSubscription, names: Map<number, string>) => pushNotice
}

/**
 * @class SendNoticesUseCase
 * @description Tells the users what needs their attention, without the application open.
 */
export class SendNoticesUseCase {
  constructor (
    private readonly pushRepository: PushPrismaRepository,
    private readonly userRepository: UserPFPrismaRepository,
    private readonly budgetRepository: BudgetPrismaRepository,
    private readonly transactionRepository: TransactionPFPrismaRepository,
    private readonly scheduledJobRepository: ScheduledJobPrismaRepository,
    private readonly pushService: PushService
  ) {}

  /**
   * @param {Date} now - Current moment.
   * @returns {Promise<number>} How many notices were sent.
   */
  public async execute (now: Date = new Date()): Promise<number> {
    if (this.pushService.publicKey === null || !this.isDaytime(now)) return 0

    const byUser = new Map<number, PushSubscription[]>()
    for (const subscription of await this.pushRepository.findAll()) {
      byUser.set(subscription.idUser, [...(byUser.get(subscription.idUser) ?? []), subscription])
    }

    const names = new Map<string, Map<number, string>>()
    let sent: number = 0

    for (const [idUser, subscriptions] of byUser) {
      try {
        for (const { language } of subscriptions) {
          if (!names.has(language)) names.set(language, await this.pushRepository.categoryNames(language))
        }
        for (const notice of await this.noticesFor(idUser, today(now))) {
          if (await this.deliver(idUser, notice, subscriptions, names)) sent++
        }
      } catch (error) {
        // The problem of one user must not leave the rest without notices
        console.error(`The notices of user ${idUser} could not be prepared`, error)
      }
    }

    return sent
  }

  /**
   * Sends a notice to every browser of a user, once.
   *
   * @private
   * @param {number} idUser - Who it is for.
   * @param {pendingNotice} notice - What to send.
   * @param {PushSubscription[]} subscriptions - Their browsers.
   * @param {Map<string, Map<number, string>>} names - Names of the categories in each language.
   * @returns {Promise<boolean>} Whether it reached any of them.
   */
  private async deliver (idUser: number, notice: pendingNotice, subscriptions: PushSubscription[], names: Map<string, Map<number, string>>): Promise<boolean> {
    if (!await this.pushRepository.claim(idUser, notice.key)) return false

    const results: pushResult[] = await Promise.all(subscriptions.map(async (subscription: PushSubscription): Promise<pushResult> => {
      const result: pushResult = await this.pushService.send(subscription, notice.write(subscription, names.get(subscription.language) ?? new Map()))
      if (result === 'gone') await this.pushRepository.forget(subscription.endpoint)

      return result
    }))

    const isSent: boolean = results.includes('sent')
    if (!isSent && results.includes('failed')) await this.pushRepository.release(idUser, notice.key)

    return isSent
  }

  /**
   * Everything a user should know that day.
   *
   * @private
   * @param {number} idUser - The user.
   * @param {Date} day - Current day.
   * @returns {Promise<pendingNotice[]>}
   */
  private async noticesFor (idUser: number, day: Date): Promise<pendingNotice[]> {
    const from: Date = new Date(Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), 1) + MIDNIGHT_OFFSET)
    const to: Date = new Date(Date.UTC(day.getUTCFullYear(), day.getUTCMonth() + 1, 1) + MIDNIGHT_OFFSET - 1)
    const [accounts, budgets, spending, jobs] = await Promise.all([
      this.userRepository.findAccountsByUserId(idUser),
      this.budgetRepository.findByUserInRange(idUser, from, to),
      this.transactionRepository.sumExpensesByCategory(idUser, from, to),
      this.scheduledJobRepository.findByUser(idUser)
    ])

    return [...this.fromCards(accounts, day), ...this.fromBudgets(budgets, spending), ...this.fromJobs(jobs, day)]
  }

  private fromCards (accounts: Account[], day: Date): pendingNotice[] {
    return accounts.flatMap((account: Account): pendingNotice[] => {
      const { creditUsed } = account
      if (account.isArchived || !isCreditAccountType(account.accountType?.name)) return []
      if (account.paymentDueDate === undefined || creditUsed === undefined || creditUsed <= 0) return []

      const paymentDueDate: Date = nextMonthly(account.paymentDueDate, day)

      const days: number = Math.round((paymentDueDate.getTime() - day.getTime()) / MS_PER_DAY)
      if (!DUE_DAYS.includes(days)) return []

      return [{
        key: `card-${account.id}-${toDayString(paymentDueDate)}-${days}`,
        write: (to: PushSubscription) => ({
          ...textsIn(to.language).cardDue(account.name, this.money(creditUsed, to), days),
          path: '/dashboard/cards',
          tag: `card-${account.id}`
        })
      }]
    })
  }

  private fromBudgets (budgets: Budget[], spending: categorySpend[]): pendingNotice[] {
    const spent: Map<number, number> = new Map(spending.map((row: categorySpend): [number, number] => [row.idCategory, row.total]))

    return budgets.flatMap((budget: Budget): pendingNotice[] => {
      const total: number = spent.get(budget.idCategory) ?? 0
      if (budget.amount <= 0 || total < budget.amount * WARNING_SHARE) return []

      const isExceeded: boolean = total > budget.amount

      return [{
        key: `budget-${budget.id}-${isExceeded ? 'exceeded' : 'warning'}`,
        write: (to: PushSubscription, names: Map<number, string>) => ({
          ...textsIn(to.language)[isExceeded ? 'budgetExceeded' : 'budgetWarning'](
            names.get(budget.idCategory) ?? budget.category?.name ?? '',
            this.money(total, to),
            this.money(budget.amount, to)
          ),
          path: '/dashboard/budgets',
          tag: `budget-${budget.id}`
        })
      }]
    })
  }

  private fromJobs (jobs: ScheduledJob[], day: Date): pendingNotice[] {
    return jobs
      .filter((job: ScheduledJob) => job.lastRunDate?.getTime() === day.getTime())
      .map((job: ScheduledJob): pendingNotice => ({
        key: `job-${job.id}-${toDayString(day)}`,
        write: (to: PushSubscription) => ({
          ...textsIn(to.language).jobRegistered(job.name, this.money(isIncomeCategoryType(job.category?.categoryType?.name) ? job.amount : -job.amount, to)),
          path: '/dashboard/transactions',
          tag: `job-${job.id}`
        })
      }))
  }

  private money (amount: number, to: PushSubscription): string {
    return new Intl.NumberFormat(textsIn(to.language).locale, { style: 'currency', currency: to.currency, currencyDisplay: 'narrowSymbol' }).format(amount)
  }

  private isDaytime (now: Date): boolean {
    const hour: number = Number(new Intl.DateTimeFormat('en-US', { hour: 'numeric', hourCycle: 'h23', timeZone: SCHEDULE_TIME_ZONE }).format(now))

    return hour >= FIRST_HOUR && hour < LAST_HOUR
  }
}
