/**
 * @file goal.controller.ts
 * @description HTTP layer of the goal module.
 * @module Controllers/Goal
 */

// -DTO's imports
import { createGoalDTO, saveGoalMovementDTO, updateGoalDTO } from '@application/dtos/goal/goal.dto'
import { signInSummary } from '@application/dtos/auth/signIn.dto'

// -Use case's imports
import { ContributeGoalUseCase } from '@application/use-cases/goal/contributeGoalUseCase'
import { CreateGoalUseCase } from '@application/use-cases/goal/createGoalUseCase'
import { DeleteGoalMovementUseCase } from '@application/use-cases/goal/deleteGoalMovementUseCase'
import { DeleteGoalUseCase } from '@application/use-cases/goal/deleteGoalUseCase'
import { GetGoalsUseCase } from '@application/use-cases/goal/getGoalsUseCase'
import { UpdateGoalMovementUseCase } from '@application/use-cases/goal/updateGoalMovementUseCase'
import { UpdateGoalUseCase } from '@application/use-cases/goal/updateGoalUseCase'

// -Entity's import
import { Goal } from '@domain/entities/goal.entity'
import { GoalMovement } from '@domain/entities/goalMovement.entity'

// -Constant's imports
import { clientErrorStatusCodes } from '@shared/constants/http/clientErroStatusCode'
import { successStatusCodes } from '@shared/constants/http/successStatusCode'

// -Utility's imports
import { HttpError } from '@shared/utils/error/httpError'
import { errorResponseHttp } from '@shared/utils/errorResponseHttp'
import { successResponseHttp } from '@shared/utils/successResponseHttp'

// -Express imports
import { Request, Response } from 'express'

export class GoalController {
  constructor (
    private readonly getGoalsUseCase: GetGoalsUseCase,
    private readonly createGoalUseCase: CreateGoalUseCase,
    private readonly updateGoalUseCase: UpdateGoalUseCase,
    private readonly deleteGoalUseCase: DeleteGoalUseCase,
    private readonly contributeGoalUseCase: ContributeGoalUseCase,
    private readonly updateGoalMovementUseCase: UpdateGoalMovementUseCase,
    private readonly deleteGoalMovementUseCase: DeleteGoalMovementUseCase
  ) {}

  /**
   * Goals of the authenticated user.
   *
   * @param {Request} req - The request.
   * @param {Response} res - The response.
   * @returns {Promise<void>}
   */
  public async getGoals (req: Request, res: Response): Promise<void> {
    try {
      const idUser: number = this.authenticatedUserId(req)

      const resGetGoals: Goal[] = await this.getGoalsUseCase.execute(idUser)

      successResponseHttp<Goal[]>(res, {
        statusCode: successStatusCodes.OK,
        data: resGetGoals,
        message: 'goals successfully returned'
      })
    } catch (error: any) {
      void errorResponseHttp(res, error)
    }
  }

  /**
   * Creates a goal for the authenticated user.
   *
   * @param {Request} req - Carries the goal in the body.
   * @param {Response} res - The response.
   * @returns {Promise<void>}
   */
  public async createGoal (req: Request, res: Response): Promise<void> {
    try {
      const idUser: number = this.authenticatedUserId(req)

      const createGoal: createGoalDTO = {
        idUser,
        name: String(req.body.name).trim(),
        targetAmount: Number(req.body.targetAmount),
        currentAmount: req.body.currentAmount !== undefined ? Number(req.body.currentAmount) : 0,
        targetDate: new Date(String(req.body.targetDate)),
        idAccount: req.body.idAccount ?? null
      }

      const resCreateGoal: Goal = await this.createGoalUseCase.execute(createGoal)

      successResponseHttp<Goal>(res, {
        statusCode: successStatusCodes.CREATED,
        data: resCreateGoal,
        message: 'goal successfully created'
      })
    } catch (error: any) {
      void errorResponseHttp(res, error)
    }
  }

  /**
   * Updates a goal of the authenticated user.
   *
   * @param {Request} req - Carries the identifier in the route and the changes in the body.
   * @param {Response} res - The response.
   * @returns {Promise<void>}
   */
  public async updateGoal (req: Request, res: Response): Promise<void> {
    try {
      const idUser: number = this.authenticatedUserId(req)
      const goalId: number = Number(req.params.id)

      const updateGoal: updateGoalDTO = {}
      if (req.body.name !== undefined) updateGoal.name = String(req.body.name).trim()
      if (req.body.targetAmount !== undefined) updateGoal.targetAmount = Number(req.body.targetAmount)
      if (req.body.idAccount !== undefined) updateGoal.idAccount = req.body.idAccount
      if (req.body.targetDate !== undefined) updateGoal.targetDate = new Date(String(req.body.targetDate))

      const resUpdateGoal: Goal = await this.updateGoalUseCase.execute(goalId, idUser, updateGoal)

      successResponseHttp<Goal>(res, {
        statusCode: successStatusCodes.OK,
        data: resUpdateGoal,
        message: 'goal successfully updated'
      })
    } catch (error: any) {
      void errorResponseHttp(res, error)
    }
  }

  /**
   * Moves money in or out of a goal of the authenticated user.
   *
   * @param {Request} req - Carries the identifier in the route and the movement in the body.
   * @param {Response} res - The response.
   * @returns {Promise<void>}
   */
  public async contributeGoal (req: Request, res: Response): Promise<void> {
    try {
      const idUser: number = this.authenticatedUserId(req)
      const goalId: number = Number(req.params.id)

      const registered: GoalMovement = await this.contributeGoalUseCase.execute(goalId, idUser, this.movementFrom(req))

      successResponseHttp<GoalMovement>(res, {
        statusCode: successStatusCodes.OK,
        data: registered,
        message: 'contribution successfully registered'
      })
    } catch (error: any) {
      void errorResponseHttp(res, error)
    }
  }

  /**
   * Corrects a movement of a goal of the authenticated user.
   *
   * @param {Request} req - Carries both identifiers in the route and the movement in the body.
   * @param {Response} res - The response.
   * @returns {Promise<void>}
   */
  public async updateGoalMovement (req: Request, res: Response): Promise<void> {
    try {
      const updated: GoalMovement = await this.updateGoalMovementUseCase.execute(
        Number(req.params.id),
        Number(req.params.idMovement),
        this.authenticatedUserId(req),
        this.movementFrom(req)
      )

      successResponseHttp<GoalMovement>(res, { statusCode: successStatusCodes.OK, data: updated, message: 'goal movement successfully updated' })
    } catch (error: any) {
      void errorResponseHttp(res, error)
    }
  }

  /**
   * Removes a movement of a goal of the authenticated user.
   *
   * @param {Request} req - Carries both identifiers in the route.
   * @param {Response} res - The response.
   * @returns {Promise<void>}
   */
  public async deleteGoalMovement (req: Request, res: Response): Promise<void> {
    try {
      const idMovement: number = Number(req.params.idMovement)
      await this.deleteGoalMovementUseCase.execute(Number(req.params.id), idMovement, this.authenticatedUserId(req))

      successResponseHttp<number>(res, { statusCode: successStatusCodes.NO_CONTENT, data: idMovement, message: 'goal movement successfully deleted' })
    } catch (error: any) {
      void errorResponseHttp(res, error)
    }
  }

  /**
   * Deletes a goal of the authenticated user.
   *
   * @param {Request} req - Carries the identifier in the route.
   * @param {Response} res - The response.
   * @returns {Promise<void>}
   */
  public async deleteGoal (req: Request, res: Response): Promise<void> {
    try {
      const idUser: number = this.authenticatedUserId(req)
      const goalId: number = Number(req.params.id)

      await this.deleteGoalUseCase.execute(goalId, idUser)

      successResponseHttp<number>(res, {
        statusCode: successStatusCodes.NO_CONTENT,
        data: goalId,
        message: 'goal successfully deleted'
      })
    } catch (error: any) {
      void errorResponseHttp(res, error)
    }
  }

  /**
   * The movement of a request. Without a date it happened now.
   *
   * @private
   * @param {Request} req - The request.
   * @returns {saveGoalMovementDTO}
   */
  private movementFrom ({ body }: Request): saveGoalMovementDTO {
    return {
      amount: Number(body.amount),
      note: String(body.note ?? '').trim(),
      movementDate: body.movementDate !== undefined ? new Date(String(body.movementDate)) : new Date()
    }
  }

  /**
   * The caller, taken from the access token.
   *
   * Never from the request: a goal identifies its owner, so reading the user
   * from the body or the URL would let any valid token act on anybody's goals.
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
