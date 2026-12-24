/**
 * @file deleteGoalUseCase.ts
 * @description This use case handles the logic for deleting a goal.
 * It validates the goal's existence and that it belongs to the caller.
 *
 * @module UseCases/Goal
 */

// -Entity's import
import { Goal } from '@domain/entities/goal.entity'

// -Repository's import
import { GoalPrismaRepository } from '@infrastructure/repositories/prisma/goal/goalPrismaRepository'

// -Utility's import for HTTP responses and error handling
import { clientErrorStatusCodes } from '@shared/constants/http/clientErroStatusCode'
import { HttpError } from '@shared/utils/error/httpError'

/**
 * @class DeleteGoalUseCase
 * @description Use case for deleting a goal.
 */
export class DeleteGoalUseCase {
  constructor (
    /**
     * @constructor
     * @param {GoalPrismaRepository} goalRepository - The repository for goal data.
     */
    private readonly goalRepository: GoalPrismaRepository
  ) {}

  /**
   * @method execute
   * @description Executes the use case to delete a goal.
   *
   * @param {number} goalId - The goal to delete.
   * @param {number} idUser - The caller, taken from the access token.
   * @returns {Promise<void>}
   * @throws {HttpError} When the goal does not exist or belongs to somebody else.
   */
  public async execute (goalId: number, idUser: number): Promise<void> {
    const goal: Goal | null = await this.goalRepository.findById(goalId)
    if (goal === null) throw new HttpError(clientErrorStatusCodes.NOT_FOUND, 'goal not found')
    if (goal.idUser !== idUser) throw new HttpError(clientErrorStatusCodes.FORBIDDEN, 'goal does not belong to the user')

    await this.goalRepository.delete(goalId)
  }
}
