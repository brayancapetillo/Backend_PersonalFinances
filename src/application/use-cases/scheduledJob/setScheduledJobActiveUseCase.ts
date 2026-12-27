/**
 * @file setScheduledJobActiveUseCase.ts
 * @description Pauses or resumes a scheduled job.
 *
 * @module UseCases/ScheduledJob
 */

// -DTO's import
import { scheduledJobListItemDTO } from '@application/dtos/scheduledJob/scheduledJob.dto'

// -Entity's import
import { ScheduledJob } from '@domain/entities/scheduledJob.entity'

// -Service's imports
import { ScheduledJobAccess } from '@application/services/scheduledJob/scheduledJobAccess'
import { toListItem } from '@application/services/scheduledJob/toListItem'

// -Repository's import
import { ScheduledJobPrismaRepository } from '@infrastructure/repositories/prisma/scheduledJob/scheduledJobPrismaRepository'

// -Utility's import
import { addDays, latest, nextRunAfter, today } from '@shared/utils/schedule/schedule'

/**
 * @class SetScheduledJobActiveUseCase
 * @description Pauses or resumes a scheduled job.
 */
export class SetScheduledJobActiveUseCase {
  constructor (
    private readonly scheduledJobRepository: ScheduledJobPrismaRepository,
    private readonly scheduledJobAccess: ScheduledJobAccess
  ) {}

  /**
   * Resuming looks ahead from today: what fell while it was paused is not
   * registered, because pausing it was asking for exactly that.
   *
   * @param {number} jobId - Job to change.
   * @param {boolean} isActive - Whether it keeps running.
   * @param {number} idUser - The caller, taken from the access token.
   * @returns {Promise<scheduledJobListItemDTO>}
   * @throws {HttpError} When the job is not of the caller.
   */
  public async execute (jobId: number, isActive: boolean, idUser: number): Promise<scheduledJobListItemDTO> {
    const job: ScheduledJob = await this.scheduledJobAccess.ownedJob(jobId, idUser)

    const yesterday: Date = addDays(today(), -1)
    const nextRunDate: Date = nextRunAfter(job, latest(yesterday, job.lastRunDate ?? yesterday))

    return toListItem(await this.scheduledJobRepository.setActive(jobId, isActive, nextRunDate))
  }
}
