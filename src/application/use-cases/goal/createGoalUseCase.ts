/**
 * @file createGoalUseCase.ts
 * @description This use case handles the logic for creating a goal.
 * It validates the amounts, the deadline and that the name is not already used.
 *
 * @module UseCases/Goal
 */

// -DTO's import
import { createGoalDTO } from '@application/dtos/goal/goal.dto'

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
 * @class CreateGoalUseCase
 * @description Use case for creating a goal.
 */
export class CreateGoalUseCase {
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
   * @description Executes the use case to create a goal.
   *
   * @param {createGoalDTO} createGoal - The goal to create.
   * @returns {Promise<Goal>} A promise that resolves with the created goal.
   * @throws {HttpError} When the deadline is in the past, what is already
   * saved exceeds the target, or the user already has a goal by that name.
   */
  public async execute (createGoal: createGoalDTO): Promise<Goal> {
    if (createGoal.targetDate.getTime() < Date.now()) {
      throw new HttpError(clientErrorStatusCodes.BAD_REQUEST, 'targetDate must be in the future')
    }

    if (createGoal.idAccount != null) {
      await this.goalAccess.validateAccount(createGoal.idAccount, createGoal.idUser)
    } else if (createGoal.currentAmount > createGoal.targetAmount) {
      throw new HttpError(clientErrorStatusCodes.BAD_REQUEST, 'currentAmount cannot exceed targetAmount')
    }

    const existing: Goal | null = await this.goalRepository.findByUserAndName(createGoal.idUser, createGoal.name)
    if (existing !== null) throw new HttpError(clientErrorStatusCodes.CONFLICT, 'a goal with that name already exists')

    return await this.goalRepository.create(createGoal)
  }
}
