/**
 * @file summary.controller.ts
 * @description Controller for the dashboard summary.
 * @module Controller/Summary
 */

// -Library and tool imports
import { Request, Response } from 'express'

// -DTO's imports
import { balanceProjectionDTO } from '@application/dtos/summary/balanceProjection.dto'
import { dashboardSummaryDTO } from '@application/dtos/summary/dashboardSummary.dto'
import { signInSummary } from '@application/dtos/auth/signIn.dto'

// -Use Case's import
import { GetSummaryUseCase } from '@application/use-cases/summary/getSummaryUseCase'
import { ProjectBalanceUseCase } from '@application/use-cases/summary/projectBalanceUseCase'

// -Utility imports for HTTP responses and error handling
import { clientErrorStatusCodes } from '@shared/constants/http/clientErroStatusCode'
import { successStatusCodes } from '@shared/constants/http/successStatusCode'
import { successResponseHttp } from '@shared/utils/successResponseHttp'
import { errorResponseHttp } from '@shared/utils/errorResponseHttp'
import { HttpError } from '@shared/utils/error/httpError'
import { authenticatedUserId } from '@shared/utils/request/authenticatedUserId'

/**
 * @class SummaryController
 * @description Handles the dashboard summary process.
 */
export class SummaryController {
  constructor (
    private readonly getSummaryUseCase: GetSummaryUseCase,
    private readonly projectBalanceUseCase: ProjectBalanceUseCase
  ) {}

  /**
   * Returns the totals, the breakdown by category and the monthly flow for a
   * period. The owner comes from the access token, not from the query.
   *
   * @param {Request} req - The HTTP request, carrying from and to in its query.
   * @param {Response} res - The HTTP response.
   */
  public async getSummary (req: Request, res: Response): Promise<void> {
    try {
      const authenticatedUser: signInSummary = req.user as signInSummary

      if (authenticatedUser?.id === undefined) {
        throw new HttpError(clientErrorStatusCodes.UNAUTHORIZED, 'invalid token')
      }

      const from: Date = new Date(String(req.query.from))
      const to: Date = new Date(String(req.query.to))

      if (from.getTime() > to.getTime()) {
        throw new HttpError(clientErrorStatusCodes.BAD_REQUEST, 'from must be earlier than to')
      }

      const summary: dashboardSummaryDTO = await this.getSummaryUseCase.execute(authenticatedUser.id, from, to)

      successResponseHttp<dashboardSummaryDTO>(res, { statusCode: successStatusCodes.OK, data: summary, message: 'return dashboard summary' })
    } catch (error: any) {
      void errorResponseHttp(res, error)
    }
  }

  /**
   * How much money there will be at the end of the month.
   *
   * @param {Request} req - The HTTP request.
   * @param {Response} res - The HTTP response.
   */
  public async getProjection (req: Request, res: Response): Promise<void> {
    try {
      const projection: balanceProjectionDTO = await this.projectBalanceUseCase.execute(authenticatedUserId(req))

      successResponseHttp<balanceProjectionDTO>(res, { statusCode: successStatusCodes.OK, data: projection, message: 'return balance projection' })
    } catch (error: any) {
      void errorResponseHttp(res, error)
    }
  }
}
