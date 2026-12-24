/**
 * @file contributeGoalUseCase.ts
 * @description This use case handles the logic for moving money in or out of a
 * goal. The client sends the movement and the server adds it to the balance.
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
 * @class ContributeGoalUseCase
 * @description Use case for adding to or withdrawing from a goal.
 */
export class ContributeGoalUseCase {
  constructor (
    /**
     * @constructor
     * @param {GoalPrismaRepository} goalRepository - The repository for goal data.
     */
    private readonly goalRepository: GoalPrismaRepository
  ) {}

  /**
   * @method execute
   * @description Executes the use case to move money in or out of a goal.
   *
   * The amount is added to the stored balance rather than replacing it: two
   * contributions sent from different tabs both land, which would not be the
   * case if the client computed the new total and sent that.
   *
   * @param {number} goalId - The goal to move money into.
   * @param {number} idUser - The caller, taken from the access token.
   * @param {number} amount - How much goes in; negative takes money out.
   * @returns {Promise<Goal>} A promise that resolves with the updated goal.
   * @throws {HttpError} When the goal does not exist, belongs to somebody
   * else, or the movement would leave the balance outside zero and the target.
   */
  public async execute (goalId: number, idUser: number, amount: number): Promise<Goal> {
    const goal: Goal | null = await this.goalRepository.findById(goalId)
    if (goal === null) throw new HttpError(clientErrorStatusCodes.NOT_FOUND, 'goal not found')
    if (goal.idUser !== idUser) throw new HttpError(clientErrorStatusCodes.FORBIDDEN, 'goal does not belong to the user')

    const updatedGoal: Goal | null = await this.goalRepository.contribute(goal, amount)
    if (updatedGoal !== null) return updatedGoal

    if (amount < 0) throw new HttpError(clientErrorStatusCodes.BAD_REQUEST, 'the goal cannot hold a negative balance')
    throw new HttpError(clientErrorStatusCodes.BAD_REQUEST, 'the contribution exceeds the target amount')
  }
}
