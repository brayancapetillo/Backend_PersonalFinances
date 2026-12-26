/**
 * @file updateScheduledJobUseCase.ts
 * @description Updates a scheduled job.
 *
 * @module UseCases/ScheduledJob
 */

// -DTO's import
import { saveScheduledJobDTO, scheduledJobListItemDTO } from '@application/dtos/scheduledJob/scheduledJob.dto'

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
 * @class UpdateScheduledJobUseCase
 * @description Updates a scheduled job.
 */
export class UpdateScheduledJobUseCase {
  constructor (
    private readonly scheduledJobRepository: ScheduledJobPrismaRepository,
    private readonly scheduledJobAccess: ScheduledJobAccess
  ) {}

  /**
   * The next run is worked out again, but always after the last one: changing
   * the amount on the very day it ran must not register it twice.
   *
   * @param {number} jobId - Job to update.
   * @param {saveScheduledJobDTO} changes - The new values.
   * @param {number} idUser - The caller, taken from the access token.
   * @returns {Promise<scheduledJobListItemDTO>}
   * @throws {HttpError} When the job is not of the caller, or what it points at
   * is not valid.
   */
  public async execute (jobId: number, changes: saveScheduledJobDTO, idUser: number): Promise<scheduledJobListItemDTO> {
    const job: ScheduledJob = await this.scheduledJobAccess.ownedJob(jobId, idUser)
    await this.scheduledJobAccess.validate(changes, idUser)

    const yesterday: Date = addDays(today(), -1)
    const nextRunDate: Date = nextRunAfter(changes, latest(yesterday, job.lastRunDate ?? yesterday))

    return toListItem(await this.scheduledJobRepository.update(jobId, changes, nextRunDate))
  }
}
