/**
 * @file updateGoalUseCase.ts
 * @description This use case handles the logic for updating a goal.
 * It validates the goal's existence and that it belongs to the caller.
 *
 * @module UseCases/Goal
 */

// -DTO's import
import { updateGoalDTO } from '@application/dtos/goal/goal.dto'

// -Entity's import
import { Goal } from '@domain/entities/goal.entity'

// -Service's import
import { GoalAccess } from '@application/services/goal/goalAccess'

// -Repository's import
import { GoalPrismaRepository } from '@infrastructure/repositories/prisma/goal/goalPrismaRepository'

// -Utility's import for HTTP responses and error handling
import { clientErrorStatusCodes } from '@shared/constants/http/clientErroStatusCode'
import { HttpError } from '@shared/utils/error/httpError'

/**
 * @class UpdateGoalUseCase
 * @description Use case for updating a goal.
 */
export class UpdateGoalUseCase {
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
   * @description Executes the use case to update a goal.
   *
   * The owner is compared against the caller rather than trusted from the
   * request: the identifier travels in the URL, so without this check anyone
   * holding a valid token could edit somebody else's goal.
   *
   * @param {number} goalId - The goal to update.
   * @param {number} idUser - The caller, taken from the access token.
   * @param {updateGoalDTO} updateGoal - The fields to change.
   * @returns {Promise<Goal>} A promise that resolves with the updated goal.
   * @throws {HttpError} When the goal does not exist, belongs to somebody
   * else, the resulting amounts are inconsistent, or the new name is taken.
   */
  public async execute (goalId: number, idUser: number, updateGoal: updateGoalDTO): Promise<Goal> {
    const goal: Goal = await this.goalAccess.ownedGoal(goalId, idUser)
    const idAccount: number | null = updateGoal.idAccount !== undefined ? updateGoal.idAccount : goal.idAccount
    if (idAccount !== null && idAccount !== goal.idAccount) await this.goalAccess.validateAccount(idAccount, idUser)

    const targetAmount: number = updateGoal.targetAmount ?? goal.targetAmount

    // Lowering the target below what is already saved would leave the goal
    // reading as more than complete, so it is refused rather than clamped:
    // only the user knows whether the target or the balance is the wrong one.
    // The account of one that follows it can have more than the target.
    if (idAccount === null && goal.idAccount === null && goal.currentAmount > targetAmount) {
      throw new HttpError(clientErrorStatusCodes.BAD_REQUEST, 'currentAmount cannot exceed targetAmount')
    }

    if (updateGoal.name !== undefined && updateGoal.name !== goal.name) {
      const existing: Goal | null = await this.goalRepository.findByUserAndName(idUser, updateGoal.name)
      if (existing !== null) throw new HttpError(clientErrorStatusCodes.CONFLICT, 'a goal with that name already exists')
    }

    return await this.goalRepository.update(goal, updateGoal)
  }
}
