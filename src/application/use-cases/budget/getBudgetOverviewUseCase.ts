/**
 * @file getBudgetOverviewUseCase.ts
 * @description This use case builds everything the budgets screen shows for a
 * period: each budget with what has been charged against it, and the
 * categories that are being spent on without a budget covering them.
 *
 * @module UseCases/Budget
 */

// -DTO's import
import { budgetListItemDTO, budgetOverviewDTO, unbudgetedCategoryDTO } from '@application/dtos/budget/budget.dto'

// -Entity's import
import { Budget } from '@domain/entities/budget.entity'

// -Interface's import
import { categorySpend } from '@domain/interfaces/transactionPFRepository'

// -Repository's imports
import { BudgetPrismaRepository } from '@infrastructure/repositories/prisma/budget/budgetPrismaRepository'
import { CategoryPrismaRepository } from '@infrastructure/repositories/prisma/category/categoryPrismaRepository'
import { TransactionPFPrismaRepository } from '@infrastructure/repositories/prisma/transactionPF/transactionPFPrismaRepository'

// -Entity's import
import { Category } from '@domain/entities/category.entity'

/** Months of history averaged to suggest an amount for an unbudgeted category. */
const SUGGESTION_MONTHS: number = 3

/**
 * @class GetBudgetOverviewUseCase
 * @description Use case for reading the budgets of a period together with
 * their consumption.
 */
export class GetBudgetOverviewUseCase {
  constructor (
    /**
     * @constructor
     * @param {BudgetPrismaRepository} budgetRepository - The repository for budget data.
     * @param {TransactionPFPrismaRepository} transactionRepository - The repository used to total the spending.
     * @param {CategoryPrismaRepository} categoryRepository - The repository used to name the categories.
     */
    private readonly budgetRepository: BudgetPrismaRepository,
    private readonly transactionRepository: TransactionPFPrismaRepository,
    private readonly categoryRepository: CategoryPrismaRepository
  ) {}

  /**
   * @method execute
   * @description Executes the use case. Reads the budgets overlapping the
   * period, charges the period's spending against them, and reports the
   * categories that were spent on with no budget to cap them.
   *
   * @param {number} idUser - The owner of the budgets.
   * @param {Date} from - Start of the period.
   * @param {Date} to - End of the period.
   * @returns {Promise<budgetOverviewDTO>} A promise that resolves with the overview.
   */
  public async execute (idUser: number, from: Date, to: Date): Promise<budgetOverviewDTO> {
    const [budgets, spending, history, categories] = await Promise.all([
      this.budgetRepository.findByUserInRange(idUser, from, to),
      this.transactionRepository.sumExpensesByCategory(idUser, from, to),
      this.transactionRepository.sumExpensesByCategory(idUser, this.historyStart(from), from),
      this.categoryRepository.getCategories(idUser)
    ])

    const spentByCategory: Map<number, number> = this.toMap(spending)
    const historyByCategory: Map<number, number> = this.toMap(history)
    const categoryById: Map<number, Category> = new Map(categories.map((category: Category): [number, Category] => [category.id, category]))

    return {
      budgets: this.toBudgetItems(budgets, spentByCategory),
      unbudgeted: this.toUnbudgeted(budgets, spending, historyByCategory, categoryById)
    }
  }

  /**
   * Shapes each budget with what the period charged against it.
   *
   * @private
   * @param {Budget[]} budgets - Budgets overlapping the period.
   * @param {Map<number, number>} spentByCategory - Spending of the period, by category.
   * @returns {budgetListItemDTO[]}
   */
  private toBudgetItems (budgets: Budget[], spentByCategory: Map<number, number>): budgetListItemDTO[] {
    return budgets.map((budget: Budget) => ({
      id: budget.id,
      idCategory: budget.idCategory,
      categoryName: budget.category?.name ?? '—',
      isOwnCategory: budget.category?.isOwn ?? false,
      idCategoryType: budget.category?.idCategoryType ?? 0,
      amount: this.round(budget.amount),
      spent: this.round(spentByCategory.get(budget.idCategory) ?? 0),
      startDate: budget.startDate,
      endDate: budget.endDate
    }))
  }

  /**
   * Categories with spending in the period and no budget covering them.
   *
   * These are the gaps in the plan, and they are the honest way to grow it:
   * the user budgets what they already spend on, instead of guessing which
   * categories to add.
   *
   * @private
   * @param {Budget[]} budgets - Budgets overlapping the period.
   * @param {categorySpend[]} spending - Spending of the period.
   * @param {Map<number, number>} historyByCategory - Spending of the preceding months.
   * @param {Map<number, Category>} categoryById - Categories of the user, by identifier.
   * @returns {unbudgetedCategoryDTO[]}
   */
  private toUnbudgeted (
    budgets: Budget[],
    spending: categorySpend[],
    historyByCategory: Map<number, number>,
    categoryById: Map<number, Category>
  ): unbudgetedCategoryDTO[] {
    const budgeted: Set<number> = new Set(budgets.map((budget: Budget) => budget.idCategory))

    return spending
      .filter((row: categorySpend) => !budgeted.has(row.idCategory))
      .map((row: categorySpend) => ({
        idCategory: row.idCategory,
        categoryName: categoryById.get(row.idCategory)?.name ?? '—',
        isOwnCategory: categoryById.get(row.idCategory)?.isOwn ?? false,
        idCategoryType: categoryById.get(row.idCategory)?.idCategoryType ?? 0,
        spent: this.round(row.total),
        suggested: this.round(this.suggestionFor(row, historyByCategory))
      }))
      .sort((first: unbudgetedCategoryDTO, second: unbudgetedCategoryDTO) => second.spent - first.spent)
  }

  /**
   * Amount to suggest for a category that has no budget.
   *
   * With history, it is the monthly average of the preceding months. Without
   * it, it is what the category has cost this period: a first month is the
   * only evidence there is, and dividing it by the averaging window would
   * suggest a third of what the user already knows they spend.
   *
   * @private
   * @param {categorySpend} row - Spending of the period for the category.
   * @param {Map<number, number>} historyByCategory - Spending of the preceding months.
   * @returns {number}
   */
  private suggestionFor (row: categorySpend, historyByCategory: Map<number, number>): number {
    const history: number | undefined = historyByCategory.get(row.idCategory)

    return history !== undefined ? history / SUGGESTION_MONTHS : row.total
  }

  /**
   * Start of the window averaged for the suggestion.
   *
   * @private
   * @param {Date} from - Start of the period on screen.
   * @returns {Date}
   */
  private historyStart (from: Date): Date {
    return new Date(from.getFullYear(), from.getMonth() - SUGGESTION_MONTHS, 1, 0, 0, 0, 0)
  }

  /**
   * Indexes spending rows by category.
   *
   * @private
   * @param {categorySpend[]} rows - Rows to index.
   * @returns {Map<number, number>}
   */
  private toMap (rows: categorySpend[]): Map<number, number> {
    return new Map(rows.map((row: categorySpend): [number, number] => [row.idCategory, row.total]))
  }

  /**
   * Rounds to two decimals, so adding floats leaves no trailing noise.
   *
   * @private
   * @param {number} value - Value to round.
   * @returns {number}
   */
  private round (value: number): number {
    return Math.round(value * 100) / 100
  }
}
