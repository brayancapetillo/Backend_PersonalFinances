/**
 * @file getScheduledJobsUseCase.ts
 * @description Lists the scheduled jobs of a user.
 *
 * @module UseCases/ScheduledJob
 */

// -DTO's import
import { scheduledJobListItemDTO } from '@application/dtos/scheduledJob/scheduledJob.dto'

// -Entity's import
import { ScheduledJob } from '@domain/entities/scheduledJob.entity'

// -Service's import
import { toListItem } from '@application/services/scheduledJob/toListItem'

// -Repository's import
import { ScheduledJobPrismaRepository } from '@infrastructure/repositories/prisma/scheduledJob/scheduledJobPrismaRepository'

/**
 * @class GetScheduledJobsUseCase
 * @description Lists the scheduled jobs of a user.
 */
export class GetScheduledJobsUseCase {
  constructor (
    private readonly scheduledJobRepository: ScheduledJobPrismaRepository
  ) {}

  /**
   * @param {number} idUser - The caller, taken from the access token.
   * @returns {Promise<scheduledJobListItemDTO[]>}
   */
  public async execute (idUser: number): Promise<scheduledJobListItemDTO[]> {
    const jobs: ScheduledJob[] = await this.scheduledJobRepository.findByUser(idUser)

    return jobs.map(toListItem)
  }
}
