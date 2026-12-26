/**
 * @file createScheduledJobUseCase.ts
 * @description Creates a scheduled job.
 *
 * @module UseCases/ScheduledJob
 */

// -DTO's import
import { saveScheduledJobDTO, scheduledJobListItemDTO } from '@application/dtos/scheduledJob/scheduledJob.dto'

// -Service's imports
import { ScheduledJobAccess } from '@application/services/scheduledJob/scheduledJobAccess'
import { toListItem } from '@application/services/scheduledJob/toListItem'

// -Repository's import
import { ScheduledJobPrismaRepository } from '@infrastructure/repositories/prisma/scheduledJob/scheduledJobPrismaRepository'

// -Utility's import
import { addDays, nextRunAfter, today } from '@shared/utils/schedule/schedule'

/**
 * @class CreateScheduledJobUseCase
 * @description Creates a scheduled job.
 */
export class CreateScheduledJobUseCase {
  constructor (
    private readonly scheduledJobRepository: ScheduledJobPrismaRepository,
    private readonly scheduledJobAccess: ScheduledJobAccess
  ) {}

  /**
   * The first run is never in the past: a start date that already went by sets
   * the rhythm, but does not register what happened before the job existed.
   *
   * @param {saveScheduledJobDTO} job - What the user decided.
   * @param {number} idUser - The caller, taken from the access token.
   * @returns {Promise<scheduledJobListItemDTO>}
   * @throws {HttpError} When what it points at is not valid.
   */
  public async execute (job: saveScheduledJobDTO, idUser: number): Promise<scheduledJobListItemDTO> {
    await this.scheduledJobAccess.validate(job, idUser)

    return toListItem(await this.scheduledJobRepository.create(job, nextRunAfter(job, addDays(today(), -1))))
  }
}
