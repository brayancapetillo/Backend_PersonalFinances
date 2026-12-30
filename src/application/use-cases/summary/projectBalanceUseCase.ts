/**
 * @file projectBalanceUseCase.ts
 * @description Works out the balance at the end of the month from the scheduled movements.
 * @module UseCases/Summary
 */

// -DTO's imports
import { balanceProjectionDTO, projectedMovementDTO } from '@application/dtos/summary/balanceProjection.dto'

// -Entity's imports
import { Account } from '@domain/entities/account.entity'
import { ScheduledJob } from '@domain/entities/scheduledJob.entity'

// -Repository's imports
import { ScheduledJobPrismaRepository } from '@infrastructure/repositories/prisma/scheduledJob/scheduledJobPrismaRepository'
import { UserPFPrismaRepository } from '@infrastructure/repositories/prisma/userPF/userPFPrismaRepository'

// -Constant's imports
import { isCreditAccountType } from '@shared/constants/finance/accountType'
import { isIncomeCategoryType } from '@shared/constants/finance/categoryType'

// -Utility's import
import { nextRunAfter, toDayString, today } from '@shared/utils/schedule/schedule'

/** A run of a scheduled job that has not happened yet, in cents. */
interface pendingRun {
  day: Date
  name: string
  cents: number
  isOnCard: boolean
}

/**
 * @class ProjectBalanceUseCase
 * @description Works out the balance at the end of the month from the scheduled movements.
 */
export class ProjectBalanceUseCase {
  constructor (
    private readonly userRepository: UserPFPrismaRepository,
    private readonly scheduledJobRepository: ScheduledJobPrismaRepository
  ) {}

  /**
   * On the same day the expenses go first: the lowest point is there to warn, so
   * it takes the worst case.
   *
   * @param {number} idUser - The caller, taken from the access token.
   * @param {Date} day - Current day.
   * @returns {Promise<balanceProjectionDTO>}
   */
  public async execute (idUser: number, day: Date = today()): Promise<balanceProjectionDTO> {
    const until: Date = new Date(Date.UTC(day.getUTCFullYear(), day.getUTCMonth() + 1, 0))
    const [everyAccount, jobs] = await Promise.all([this.userRepository.findAccountsByUserId(idUser), this.scheduledJobRepository.findByUser(idUser)])
    const accounts: Account[] = everyAccount.filter((account: Account) => !account.isArchived)
    const cards: Set<number> = new Set(accounts.filter((account: Account) => isCreditAccountType(account.accountType?.name)).map((account: Account) => account.id))

    const runs: pendingRun[] = jobs
      .filter((job: ScheduledJob) => job.isActive)
      .flatMap((job: ScheduledJob) => this.runsOf(job, until, cards.has(job.idAccount)))
      .sort((first: pendingRun, second: pendingRun) => this.compare(first, second))

    const start: number = accounts
      .filter((account: Account) => !cards.has(account.id))
      .reduce((total: number, account: Account) => total + Math.round(account.balance * 100), 0)
    let cents: number = start
    const movements: projectedMovementDTO[] = runs.filter((run: pendingRun) => !run.isOnCard).map((run: pendingRun) => {
      cents += run.cents

      return { day: toDayString(run.day), name: run.name, amount: run.cents / 100, balance: cents / 100 }
    })
    const [lowest] = [...movements].sort((first: projectedMovementDTO, second: projectedMovementDTO) => first.balance - second.balance)

    return {
      until: toDayString(until),
      balance: start / 100,
      projected: cents / 100,
      lowest: lowest !== undefined && lowest.balance < start / 100 ? { day: lowest.day, balance: lowest.balance } : null,
      cardCharges: runs.filter((run: pendingRun) => run.isOnCard).reduce((total: number, run: pendingRun) => total - run.cents, 0) / 100,
      movements
    }
  }

  /**
   * Orders the runs by day and, on the same one, the expenses first.
   *
   * @private
   * @param {pendingRun} first - One run.
   * @param {pendingRun} second - Another one.
   * @returns {number}
   */
  private compare (first: pendingRun, second: pendingRun): number {
    const days: number = first.day.getTime() - second.day.getTime()

    return days !== 0 ? days : first.cents - second.cents
  }

  /**
   * Every run of a job until a day.
   *
   * @private
   * @param {ScheduledJob} job - Job to follow.
   * @param {Date} until - Last day, included.
   * @param {boolean} isOnCard - Whether its account is a credit card.
   * @returns {pendingRun[]}
   */
  private runsOf (job: ScheduledJob, until: Date, isOnCard: boolean): pendingRun[] {
    const cents: number = Math.round(job.amount * 100) * (isIncomeCategoryType(job.category?.categoryType?.name) ? 1 : -1)
    const runs: pendingRun[] = []

    for (let day: Date = job.nextRunDate; day <= until; day = nextRunAfter(job, day)) {
      runs.push({ day, name: job.name, cents, isOnCard })
    }

    return runs
  }
}
