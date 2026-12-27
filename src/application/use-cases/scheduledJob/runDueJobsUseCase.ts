/**
 * @file runDueJobsUseCase.ts
 * @description Registers the transactions of every scheduled job whose day has come.
 *
 * @module UseCases/ScheduledJob
 */

// -Entity's import
import { ScheduledJob } from '@domain/entities/scheduledJob.entity'

// -Repository's import
import { ScheduledJobPrismaRepository } from '@infrastructure/repositories/prisma/scheduledJob/scheduledJobPrismaRepository'

// -Utility's import
import { nextRunAfter, today } from '@shared/utils/schedule/schedule'

/**
 * @class RunDueJobsUseCase
 * @description Registers the transactions of every scheduled job whose day has come.
 */
export class RunDueJobsUseCase {
  constructor (
    private readonly scheduledJobRepository: ScheduledJobPrismaRepository
  ) {}

  /**
   * Days that went by with the server off are registered too, each one on its
   * own date, so nothing is lost because the computer was not on.
   *
   * @param {Date} day - Current day.
   * @returns {Promise<number>} How many transactions were registered.
   */
  public async execute (day: Date = today()): Promise<number> {
    const jobs: ScheduledJob[] = await this.scheduledJobRepository.findDue(day)
    let registered: number = 0

    for (const job of jobs) {
      try {
        let runDate: Date = job.nextRunDate

        while (runDate <= day) {
          const nextRunDate: Date = nextRunAfter(job, runDate)
          if (!await this.scheduledJobRepository.run(job.id, runDate, nextRunDate)) break

          registered++
          runDate = nextRunDate
        }
      } catch (error) {
        // One job that fails must not leave the rest without running; it is tried again in the next round
        console.error(`Scheduled job ${job.id} could not run`, error)
      }
    }

    return registered
  }
}
