/**
 * @file deleteBudgetUseCase.ts
 * @description This use case handles the logic for deleting a budget.
 * It validates the budget's existence and that it belongs to the caller.
 *
 * @module UseCases/Budget
 */

// -Entity's import
import { Budget } from '@domain/entities/budget.entity'

// -Repository's import
import { BudgetPrismaRepository } from '@infrastructure/repositories/prisma/budget/budgetPrismaRepository'

// -Utility's import for HTTP responses and error handling
import { clientErrorStatusCodes } from '@shared/constants/http/clientErroStatusCode'
import { HttpError } from '@shared/utils/error/httpError'

/**
 * @class DeleteBudgetUseCase
 * @description Use case for deleting a budget.
 */
export class DeleteBudgetUseCase {
  constructor (
    /**
     * @constructor
     * @param {BudgetPrismaRepository} budgetRepository - The repository for budget data.
     */
    private readonly budgetRepository: BudgetPrismaRepository
  ) {}

  /**
   * @method execute
   * @description Executes the use case to delete a budget.
   *
   * @param {number} budgetId - The budget to delete.
   * @param {number} idUser - The caller, taken from the access token.
   * @returns {Promise<void>}
   * @throws {HttpError} When the budget does not exist or belongs to somebody else.
   */
  public async execute (budgetId: number, idUser: number): Promise<void> {
    const budget: Budget | null = await this.budgetRepository.findById(budgetId)
    if (budget === null) throw new HttpError(clientErrorStatusCodes.NOT_FOUND, 'budget not found')
    if (budget.idUser !== idUser) throw new HttpError(clientErrorStatusCodes.FORBIDDEN, 'budget does not belong to the user')

    await this.budgetRepository.delete(budgetId)
  }
}
