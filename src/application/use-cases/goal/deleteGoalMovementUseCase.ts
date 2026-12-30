/**
 * @file deleteGoalMovementUseCase.ts
 * @description Removes a movement of a savings goal.
 * @module UseCases/Goal
 */

// -Entity's imports
import { Goal } from '@domain/entities/goal.entity'
import { GoalMovement } from '@domain/entities/goalMovement.entity'

// -Service's import
import { GoalAccess } from '@application/services/goal/goalAccess'

// -Repository's import
import { GoalPrismaRepository } from '@infrastructure/repositories/prisma/goal/goalPrismaRepository'

/**
 * @class DeleteGoalMovementUseCase
 * @description Use case for removing a movement of a goal.
 */
export class DeleteGoalMovementUseCase {
  constructor (
    private readonly goalRepository: GoalPrismaRepository,
    private readonly goalAccess: GoalAccess
  ) {}

  /**
   * @param {number} goalId - Goal the movement is of.
   * @param {number} idMovement - Movement to remove.
   * @param {number} idUser - The caller, taken from the access token.
   * @returns {Promise<void>}
   * @throws {HttpError} When it is not of the caller, the goal follows an account, or cannot be without it.
   */
  public async execute (goalId: number, idMovement: number, idUser: number): Promise<void> {
    const goal: Goal = await this.goalAccess.goalWithMovements(goalId, idUser)
    const movement: GoalMovement = this.goalAccess.movementOf(goal, idMovement)

    if (!await this.goalRepository.deleteMovement(goal, movement)) throw this.goalAccess.doesNotFit(-movement.amount)
  }
}
