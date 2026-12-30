/**
 * @file contributeGoalUseCase.ts
 * @description Puts money into a savings goal, or takes it out.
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
 * @class ContributeGoalUseCase
 * @description Use case for moving money in or out of a goal.
 */
export class ContributeGoalUseCase {
  constructor (
    private readonly goalRepository: GoalPrismaRepository,
    private readonly goalAccess: GoalAccess
  ) {}

  /**
   * @param {number} goalId - Goal that receives the movement.
   * @param {number} idUser - The caller, taken from the access token.
   * @param {saveGoalMovementDTO} movement - The movement; negative withdraws.
   * @returns {Promise<GoalMovement>} The registered movement.
   * @throws {HttpError} When the goal is not of the caller, follows an account, or cannot hold it.
   */
  public async execute (goalId: number, idUser: number, movement: saveGoalMovementDTO): Promise<GoalMovement> {
    const goal: Goal = await this.goalAccess.goalWithMovements(goalId, idUser)

    const registered: GoalMovement | null = await this.goalRepository.addMovement(goal, movement)
    if (registered === null) throw this.goalAccess.doesNotFit(movement.amount)

    return registered
  }
}
