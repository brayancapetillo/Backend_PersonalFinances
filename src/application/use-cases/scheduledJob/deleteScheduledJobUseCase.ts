/**
 * @file deleteScheduledJobUseCase.ts
 * @description Deletes a scheduled job.
 *
 * @module UseCases/ScheduledJob
 */

// -Service's import
import { ScheduledJobAccess } from '@application/services/scheduledJob/scheduledJobAccess'

// -Repository's import
import { ScheduledJobPrismaRepository } from '@infrastructure/repositories/prisma/scheduledJob/scheduledJobPrismaRepository'

/**
 * @class DeleteScheduledJobUseCase
 * @description Deletes a scheduled job.
 */
export class DeleteScheduledJobUseCase {
  constructor (
    private readonly scheduledJobRepository: ScheduledJobPrismaRepository,
    private readonly scheduledJobAccess: ScheduledJobAccess
  ) {}

  /**
   * @param {number} jobId - Job to delete.
   * @param {number} idUser - The caller, taken from the access token.
   * @returns {Promise<void>}
   * @throws {HttpError} When the job is not of the caller.
   */
  public async execute (jobId: number, idUser: number): Promise<void> {
    await this.scheduledJobAccess.ownedJob(jobId, idUser)
    await this.scheduledJobRepository.delete(jobId)
  }
}
