/**
 * @file updateBudgetUseCase.ts
 * @description This use case handles the logic for updating a budget.
 * It validates the budget's existence and that it belongs to the caller.
 *
 * @module UseCases/Budget
 */

// -DTO's import
import { updateBudgetDTO } from '@application/dtos/budget/budget.dto'

// -Entity's import
import { Budget } from '@domain/entities/budget.entity'

// -Repository's import
import { BudgetPrismaRepository } from '@infrastructure/repositories/prisma/budget/budgetPrismaRepository'

// -Utility's import for HTTP responses and error handling
import { clientErrorStatusCodes } from '@shared/constants/http/clientErroStatusCode'
import { HttpError } from '@shared/utils/error/httpError'

/**
 * @class UpdateBudgetUseCase
 * @description Use case for updating a budget.
 */
export class UpdateBudgetUseCase {
  constructor (
    /**
     * @constructor
     * @param {BudgetPrismaRepository} budgetRepository - The repository for budget data.
     */
    private readonly budgetRepository: BudgetPrismaRepository
  ) {}

  /**
   * @method execute
   * @description Executes the use case to update a budget.
   *
   * The owner is compared against the caller rather than trusted from the
   * request: the identifier travels in the URL, so without this check anyone
   * holding a valid token could edit somebody else's budget.
   *
   * @param {number} budgetId - The budget to update.
   * @param {number} idUser - The caller, taken from the access token.
   * @param {updateBudgetDTO} updateBudget - The fields to change.
   * @returns {Promise<Budget>} A promise that resolves with the updated budget.
   * @throws {HttpError} When the budget does not exist, belongs to somebody
   * else, the resulting period is inverted, or the category would end up
   * budgeted twice over the same days.
   */
  public async execute (budgetId: number, idUser: number, updateBudget: updateBudgetDTO): Promise<Budget> {
    const budget: Budget | null = await this.budgetRepository.findById(budgetId)
    if (budget === null) throw new HttpError(clientErrorStatusCodes.NOT_FOUND, 'budget not found')
    if (budget.idUser !== idUser) throw new HttpError(clientErrorStatusCodes.FORBIDDEN, 'budget does not belong to the user')

    const startDate: Date = updateBudget.startDate ?? budget.startDate
    const endDate: Date = updateBudget.endDate ?? budget.endDate

    if (startDate > endDate) throw new HttpError(clientErrorStatusCodes.BAD_REQUEST, 'startDate must be before endDate')

    const overlapping: Budget | null = await this.budgetRepository.findOverlapping(idUser, budget.idCategory, startDate, endDate, budgetId)
    if (overlapping !== null) throw new HttpError(clientErrorStatusCodes.CONFLICT, 'category is already budgeted for that period')

    return await this.budgetRepository.update(budgetId, updateBudget)
  }
}
