/**
 * @file createBudgetUseCase.ts
 * @description This use case handles the logic for creating a budget.
 * It validates the category, refuses income categories and keeps a category
 * from being budgeted twice over the same days.
 *
 * @module UseCases/Budget
 */

// -DTO's import
import { createBudgetDTO } from '@application/dtos/budget/budget.dto'

// -Entity's imports
import { Budget } from '@domain/entities/budget.entity'
import { Category } from '@domain/entities/category.entity'

// -Repository's imports
import { BudgetPrismaRepository } from '@infrastructure/repositories/prisma/budget/budgetPrismaRepository'
import { CategoryPrismaRepository } from '@infrastructure/repositories/prisma/category/categoryPrismaRepository'

// -Constant's import
import { isIncomeCategoryType } from '@shared/constants/finance/categoryType'

// -Utility's import for HTTP responses and error handling
import { clientErrorStatusCodes } from '@shared/constants/http/clientErroStatusCode'
import { HttpError } from '@shared/utils/error/httpError'

/**
 * @class CreateBudgetUseCase
 * @description Use case for creating a budget.
 */
export class CreateBudgetUseCase {
  constructor (
    /**
     * @constructor
     * @param {BudgetPrismaRepository} budgetRepository - The repository for budget data.
     * @param {CategoryPrismaRepository} categoryRepository - The repository used to validate the category.
     */
    private readonly budgetRepository: BudgetPrismaRepository,
    private readonly categoryRepository: CategoryPrismaRepository
  ) {}

  /**
   * @method execute
   * @description Executes the use case to create a budget.
   *
   * @param {createBudgetDTO} createBudget - The budget to create.
   * @returns {Promise<Budget>} A promise that resolves with the created budget.
   * @throws {HttpError} When the period is inverted, the category does not
   * exist, the category is an income one, or the category is already budgeted
   * over those days.
   */
  public async execute (createBudget: createBudgetDTO): Promise<Budget> {
    if (createBudget.startDate > createBudget.endDate) {
      throw new HttpError(clientErrorStatusCodes.BAD_REQUEST, 'startDate must be before endDate')
    }

    const categories: Category[] = await this.categoryRepository.getCategories(createBudget.idUser)
    const category: Category | undefined = categories.find((item: Category) => item.id === createBudget.idCategory)

    if (category === undefined) throw new HttpError(clientErrorStatusCodes.NOT_FOUND, 'category not found')

    // A budget caps spending, so an income category has nothing to cap.
    if (isIncomeCategoryType(category.categoryType?.name)) {
      throw new HttpError(clientErrorStatusCodes.BAD_REQUEST, 'an income category cannot be budgeted')
    }

    const overlapping: Budget | null = await this.budgetRepository.findOverlapping(
      createBudget.idUser,
      createBudget.idCategory,
      createBudget.startDate,
      createBudget.endDate
    )

    if (overlapping !== null) {
      throw new HttpError(clientErrorStatusCodes.CONFLICT, 'category is already budgeted for that period')
    }

    const budget = new Budget(
      0,
      createBudget.idUser,
      createBudget.idCategory,
      createBudget.amount,
      createBudget.startDate,
      createBudget.endDate,
      new Date()
    )

    return await this.budgetRepository.create(budget)
  }
}
