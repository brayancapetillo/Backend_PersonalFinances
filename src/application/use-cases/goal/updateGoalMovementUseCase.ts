/**
 * @file updateGoalMovementUseCase.ts
 * @description Corrects a movement of a savings goal.
 * @module UseCases/Goal
 */

// -DTO's import
import { saveGoalMovementDTO } from '@application/dtos/goal/goal.dto'

// -Entity's imports
import { Goal } from '@domain/entities/goal.entity'
import { GoalMovement } from '@domain/entities/goalMovement.entity'

// -Service's import
import { GoalAccess } from '@application/services/goal/goalAccess'

// -Repository's import
import { GoalPrismaRepository } from '@infrastructure/repositories/prisma/goal/goalPrismaRepository'

/**
 * @class UpdateGoalMovementUseCase
 * @description Use case for correcting a movement of a goal.
 */
export class UpdateGoalMovementUseCase {
  constructor (
    private readonly goalRepository: GoalPrismaRepository,
    private readonly goalAccess: GoalAccess
  ) {}

  /**
   * @param {number} goalId - Goal the movement is of.
   * @param {number} idMovement - Movement to correct.
   * @param {number} idUser - The caller, taken from the access token.
   * @param {saveGoalMovementDTO} movement - Its new values.
   * @returns {Promise<GoalMovement>} The corrected movement.
   * @throws {HttpError} When it is not of the caller, the goal follows an account, or cannot hold it.
   */
  public async execute (goalId: number, idMovement: number, idUser: number, movement: saveGoalMovementDTO): Promise<GoalMovement> {
    const goal: Goal = await this.goalAccess.goalWithMovements(goalId, idUser)
    const previous: GoalMovement = this.goalAccess.movementOf(goal, idMovement)

    const updated: GoalMovement | null = await this.goalRepository.updateMovement(goal, previous, movement)
    if (updated === null) throw this.goalAccess.doesNotFit(movement.amount - previous.amount)

    return updated
  }
}
