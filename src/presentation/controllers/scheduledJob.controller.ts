/**
 * @file scheduledJob.controller.ts
 * @description HTTP layer of the scheduled job module.
 * @module Controllers/ScheduledJob
 */

// -DTO's imports
import { saveScheduledJobDTO, scheduledJobListItemDTO } from '@application/dtos/scheduledJob/scheduledJob.dto'
import { signInSummary } from '@application/dtos/auth/signIn.dto'

// -Use case's imports
import { CreateScheduledJobUseCase } from '@application/use-cases/scheduledJob/createScheduledJobUseCase'
import { DeleteScheduledJobUseCase } from '@application/use-cases/scheduledJob/deleteScheduledJobUseCase'
import { GetScheduledJobsUseCase } from '@application/use-cases/scheduledJob/getScheduledJobsUseCase'
import { SetScheduledJobActiveUseCase } from '@application/use-cases/scheduledJob/setScheduledJobActiveUseCase'
import { UpdateScheduledJobUseCase } from '@application/use-cases/scheduledJob/updateScheduledJobUseCase'

// -Constant's imports
import { clientErrorStatusCodes } from '@shared/constants/http/clientErroStatusCode'
import { successStatusCodes } from '@shared/constants/http/successStatusCode'

// -Type's import
import { jobFrequency } from '@shared/types/jobFrequency.type'

// -Utility's imports
import { HttpError } from '@shared/utils/error/httpError'
import { errorResponseHttp } from '@shared/utils/errorResponseHttp'
import { successResponseHttp } from '@shared/utils/successResponseHttp'

// -Express imports
import { Request, Response } from 'express'

export class ScheduledJobController {
  constructor (
    private readonly getScheduledJobsUseCase: GetScheduledJobsUseCase,
    private readonly createScheduledJobUseCase: CreateScheduledJobUseCase,
    private readonly updateScheduledJobUseCase: UpdateScheduledJobUseCase,
    private readonly setScheduledJobActiveUseCase: SetScheduledJobActiveUseCase,
    private readonly deleteScheduledJobUseCase: DeleteScheduledJobUseCase
  ) {}

  /**
   * Scheduled jobs of the authenticated user.
   *
   * @param {Request} req - The request.
   * @param {Response} res - The response.
   * @returns {Promise<void>}
   */
  public async getScheduledJobs (req: Request, res: Response): Promise<void> {
    try {
      const jobs: scheduledJobListItemDTO[] = await this.getScheduledJobsUseCase.execute(this.authenticatedUserId(req))

      successResponseHttp<scheduledJobListItemDTO[]>(res, {
        statusCode: successStatusCodes.OK,
        data: jobs,
        message: 'scheduled jobs successfully returned'
      })
    } catch (error: any) {
      void errorResponseHttp(res, error)
    }
  }

  /**
   * Creates a scheduled job for the authenticated user.
   *
   * @param {Request} req - Carries the job in the body.
   * @param {Response} res - The response.
   * @returns {Promise<void>}
   */
  public async createScheduledJob (req: Request, res: Response): Promise<void> {
    try {
      const job: scheduledJobListItemDTO = await this.createScheduledJobUseCase.execute(this.jobFrom(req), this.authenticatedUserId(req))

      successResponseHttp<scheduledJobListItemDTO>(res, {
        statusCode: successStatusCodes.CREATED,
        data: job,
        message: 'scheduled job successfully created'
      })
    } catch (error: any) {
      void errorResponseHttp(res, error)
    }
  }

  /**
   * Updates a scheduled job of the authenticated user.
   *
   * @param {Request} req - Carries the identifier in the route and the job in the body.
   * @param {Response} res - The response.
   * @returns {Promise<void>}
   */
  public async updateScheduledJob (req: Request, res: Response): Promise<void> {
    try {
      const job: scheduledJobListItemDTO = await this.updateScheduledJobUseCase.execute(
        Number(req.params.id),
        this.jobFrom(req),
        this.authenticatedUserId(req)
      )

      successResponseHttp<scheduledJobListItemDTO>(res, {
        statusCode: successStatusCodes.OK,
        data: job,
        message: 'scheduled job successfully updated'
      })
    } catch (error: any) {
      void errorResponseHttp(res, error)
    }
  }

  /**
   * Pauses or resumes a scheduled job of the authenticated user.
   *
   * @param {Request} req - Carries the identifier in the route and the state in the body.
   * @param {Response} res - The response.
   * @returns {Promise<void>}
   */
  public async setScheduledJobActive (req: Request, res: Response): Promise<void> {
    try {
      const job: scheduledJobListItemDTO = await this.setScheduledJobActiveUseCase.execute(
        Number(req.params.id),
        req.body.isActive === true,
        this.authenticatedUserId(req)
      )

      successResponseHttp<scheduledJobListItemDTO>(res, {
        statusCode: successStatusCodes.OK,
        data: job,
        message: 'scheduled job successfully updated'
      })
    } catch (error: any) {
      void errorResponseHttp(res, error)
    }
  }

  /**
   * Deletes a scheduled job of the authenticated user.
   *
   * @param {Request} req - Carries the identifier in the route.
   * @param {Response} res - The response.
   * @returns {Promise<void>}
   */
  public async deleteScheduledJob (req: Request, res: Response): Promise<void> {
    try {
      const jobId: number = Number(req.params.id)
      await this.deleteScheduledJobUseCase.execute(jobId, this.authenticatedUserId(req))

      successResponseHttp<number>(res, {
        statusCode: successStatusCodes.NO_CONTENT,
        data: jobId,
        message: 'scheduled job successfully deleted'
      })
    } catch (error: any) {
      void errorResponseHttp(res, error)
    }
  }

  /**
   * The job of a request, already validated by the schema.
   *
   * Field by field on purpose: the body is written to the database as it is,
   * so anything extra it carried would be written too.
   *
   * @private
   * @param {Request} req - The request.
   * @returns {saveScheduledJobDTO}
   */
  private jobFrom (req: Request): saveScheduledJobDTO {
    const frequency: jobFrequency = req.body.frequency

    return {
      idAccount: Number(req.body.idAccount),
      idCategory: Number(req.body.idCategory),
      idTransactionType: Number(req.body.idTransactionType),
      name: String(req.body.name).trim(),
      amount: Number(req.body.amount),
      frequency,
      dayOfMonth: frequency === 'monthly' ? Number(req.body.dayOfMonth) : null,
      startDate: new Date(`${String(req.body.startDate)}T00:00:00.000Z`),
      // A weekly job already falls on the weekday the user chose
      advanceWeekend: (frequency === 'semimonthly' || frequency === 'monthly') && req.body.advanceWeekend === true
    }
  }

  /**
   * The caller, taken from the access token and never from the request.
   *
   * @private
   * @param {Request} req - The request.
   * @returns {number} The authenticated user.
   * @throws {HttpError} When the token carried no user.
   */
  private authenticatedUserId (req: Request): number {
    const authenticatedUser: signInSummary | undefined = req.user as signInSummary | undefined
    if (authenticatedUser === undefined) throw new HttpError(clientErrorStatusCodes.FORBIDDEN, 'user not found in the access token')

    return authenticatedUser.id
  }
}
