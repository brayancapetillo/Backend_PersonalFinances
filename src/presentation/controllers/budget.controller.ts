/**
 * @file budget.controller.ts
 * @description HTTP layer of the budget module.
 * @module Controllers/Budget
 */

// -DTO's imports
import { budgetOverviewDTO, createBudgetDTO, updateBudgetDTO } from '@application/dtos/budget/budget.dto'
import { signInSummary } from '@application/dtos/auth/signIn.dto'

// -Use case's imports
import { CreateBudgetUseCase } from '@application/use-cases/budget/createBudgetUseCase'
import { DeleteBudgetUseCase } from '@application/use-cases/budget/deleteBudgetUseCase'
import { GetBudgetOverviewUseCase } from '@application/use-cases/budget/getBudgetOverviewUseCase'
import { UpdateBudgetUseCase } from '@application/use-cases/budget/updateBudgetUseCase'

// -Entity's import
import { Budget } from '@domain/entities/budget.entity'

// -Constant's imports
import { clientErrorStatusCodes } from '@shared/constants/http/clientErroStatusCode'
import { successStatusCodes } from '@shared/constants/http/successStatusCode'

// -Utility's imports
import { HttpError } from '@shared/utils/error/httpError'
import { errorResponseHttp } from '@shared/utils/errorResponseHttp'
import { successResponseHttp } from '@shared/utils/successResponseHttp'

// -Express imports
import { Request, Response } from 'express'

export class BudgetController {
  constructor (
    private readonly getBudgetOverviewUseCase: GetBudgetOverviewUseCase,
    private readonly createBudgetUseCase: CreateBudgetUseCase,
    private readonly updateBudgetUseCase: UpdateBudgetUseCase,
    private readonly deleteBudgetUseCase: DeleteBudgetUseCase
  ) {}

  /**
   * Budgets of the period with their consumption, plus the categories being
   * spent on without a budget.
   *
   * @param {Request} req - Carries `from` and `to` in the query string.
   * @param {Response} res - The response.
   * @returns {Promise<void>}
   */
  public async getBudgets (req: Request, res: Response): Promise<void> {
    try {
      const idUser: number = this.authenticatedUserId(req)

      const from: Date = new Date(String(req.query.from))
      const to: Date = new Date(String(req.query.to))

      if (from > to) throw new HttpError(clientErrorStatusCodes.BAD_REQUEST, 'from must be before to')

      const resGetBudgets: budgetOverviewDTO = await this.getBudgetOverviewUseCase.execute(idUser, from, to)

      successResponseHttp<budgetOverviewDTO>(res, {
        statusCode: successStatusCodes.OK,
        data: resGetBudgets,
        message: 'budgets successfully returned'
      })
    } catch (error: any) {
      void errorResponseHttp(res, error)
    }
  }

  /**
   * Creates a budget for the authenticated user.
   *
   * @param {Request} req - Carries the budget in the body.
   * @param {Response} res - The response.
   * @returns {Promise<void>}
   */
  public async createBudget (req: Request, res: Response): Promise<void> {
    try {
      const idUser: number = this.authenticatedUserId(req)

      const createBudget: createBudgetDTO = {
        idUser,
        idCategory: Number(req.body.idCategory),
        amount: Number(req.body.amount),
        startDate: new Date(String(req.body.startDate)),
        endDate: new Date(String(req.body.endDate))
      }

      const resCreateBudget: Budget = await this.createBudgetUseCase.execute(createBudget)

      successResponseHttp<Budget>(res, {
        statusCode: successStatusCodes.CREATED,
        data: resCreateBudget,
        message: 'budget successfully created'
      })
    } catch (error: any) {
      void errorResponseHttp(res, error)
    }
  }

  /**
   * Updates a budget of the authenticated user.
   *
   * @param {Request} req - Carries the identifier in the route and the changes in the body.
   * @param {Response} res - The response.
   * @returns {Promise<void>}
   */
  public async updateBudget (req: Request, res: Response): Promise<void> {
    try {
      const idUser: number = this.authenticatedUserId(req)
      const budgetId: number = Number(req.params.id)

      const updateBudget: updateBudgetDTO = {}
      if (req.body.amount !== undefined) updateBudget.amount = Number(req.body.amount)
      if (req.body.startDate !== undefined) updateBudget.startDate = new Date(String(req.body.startDate))
      if (req.body.endDate !== undefined) updateBudget.endDate = new Date(String(req.body.endDate))

      const resUpdateBudget: Budget = await this.updateBudgetUseCase.execute(budgetId, idUser, updateBudget)

      successResponseHttp<Budget>(res, {
        statusCode: successStatusCodes.OK,
        data: resUpdateBudget,
        message: 'budget successfully updated'
      })
    } catch (error: any) {
      void errorResponseHttp(res, error)
    }
  }

  /**
   * Deletes a budget of the authenticated user.
   *
   * @param {Request} req - Carries the identifier in the route.
   * @param {Response} res - The response.
   * @returns {Promise<void>}
   */
  public async deleteBudget (req: Request, res: Response): Promise<void> {
    try {
      const idUser: number = this.authenticatedUserId(req)
      const budgetId: number = Number(req.params.id)

      await this.deleteBudgetUseCase.execute(budgetId, idUser)

      successResponseHttp<number>(res, {
        statusCode: successStatusCodes.NO_CONTENT,
        data: budgetId,
        message: 'budget successfully deleted'
      })
    } catch (error: any) {
      void errorResponseHttp(res, error)
    }
  }

  /**
   * The caller, taken from the access token.
   *
   * Never from the request: a budget identifies its owner, so reading the user
   * from the body or the URL would let any valid token act on anybody's plan.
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
