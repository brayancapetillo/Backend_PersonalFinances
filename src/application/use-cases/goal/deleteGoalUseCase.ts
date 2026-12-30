/**
 * @file deleteGoalUseCase.ts
 * @description This use case handles the logic for deleting a goal.
 * It validates the goal's existence and that it belongs to the caller.
 *
 * @module UseCases/Goal
 */

// -Service's import
import { GoalAccess } from '@application/services/goal/goalAccess'

// -Repository's import
import { GoalPrismaRepository } from '@infrastructure/repositories/prisma/goal/goalPrismaRepository'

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
    private readonly goalRepository: GoalPrismaRepository,
    private readonly goalAccess: GoalAccess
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
    await this.goalAccess.ownedGoal(goalId, idUser)

    await this.goalRepository.delete(goalId)
  }
}
