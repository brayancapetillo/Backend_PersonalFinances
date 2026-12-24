/**
 * @file getGoalsUseCase.ts
 * @description This use case handles the logic for listing the goals of a user.
 *
 * @module UseCases/Goal
 */

// -Entity's import
import { Goal } from '@domain/entities/goal.entity'

// -Repository's import
import { GoalPrismaRepository } from '@infrastructure/repositories/prisma/goal/goalPrismaRepository'

/**
 * @class GetGoalsUseCase
 * @description Use case for retrieving the goals of a user.
 */
export class GetGoalsUseCase {
  constructor (
    /**
     * @constructor
     * @param {GoalPrismaRepository} goalRepository - The repository for goal data.
     */
    private readonly goalRepository: GoalPrismaRepository
  ) {}

  /**
   * @method execute
   * @description Executes the use case to list the goals of a user.
   *
   * Everything the screen shows beyond these fields — progress, days left,
   * how much has to be set aside each month — is arithmetic over them, so it
   * is worked out on the client rather than sent down precomputed.
   *
   * @param {number} idUser - The owner of the goals.
   * @returns {Promise<Goal[]>} A promise that resolves with the goals.
   */
  public async execute (idUser: number): Promise<Goal[]> {
    return await this.goalRepository.findByUser(idUser)
  }
}
