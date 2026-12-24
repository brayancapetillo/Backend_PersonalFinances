/**
 * @file budgetPrismaRepository.ts
 * @description Prisma implementation of the budget repository.
 * @module Repositories/Budget
 */

// - Prisma's imports
import { budget as prismaBudget, category as prismaCategory, categoryType as prismaCategoryType, PrismaClient } from '@prisma/client'

// - DTO's imports
import { updateBudgetDTO } from '@application/dtos/budget/budget.dto'

// - Entity's imports
import { Budget } from '@domain/entities/budget.entity'

// - Interface's imports
import { IBudgetRepository } from '@domain/interfaces/budgetRepository'

// - Mapper's imports
import { toDomainBudget } from '@infrastructure/mappers/budget/budgetMapper'

/** Row shape returned by every read, so the category always travels resolved. */
type budgetWithCategory = prismaBudget & { category?: prismaCategory & { categoryType?: prismaCategoryType } }

export class BudgetPrismaRepository implements IBudgetRepository {
  private readonly prisma: PrismaClient

  constructor (prisma: PrismaClient) { this.prisma = prisma }

  /**
   * Finds a budget by its identifier.
   *
   * @param {number} id - Identifier of the budget.
   * @returns {Promise<Budget | null>} The budget, or null when it does not exist.
   */
  public async findById (id: number): Promise<Budget | null> {
    const budget: budgetWithCategory | null = await this.prisma.budget.findUnique({
      where: { id },
      include: { category: { include: { categoryType: true } } }
    })

    return budget !== null ? toDomainBudget(budget) : null
  }

  /**
   * Budgets of a user that overlap a period, oldest category first.
   *
   * A budget counts as belonging to the period when it overlaps it at all,
   * not only when it matches it exactly: a budget running from the 15th to
   * the 15th still governs part of the month on screen.
   *
   * @param {number} idUser - Owner of the budgets.
   * @param {Date} from - Start of the period.
   * @param {Date} to - End of the period.
   * @returns {Promise<Budget[]>} The overlapping budgets.
   */
  public async findByUserInRange (idUser: number, from: Date, to: Date): Promise<Budget[]> {
    const budgets: budgetWithCategory[] = await this.prisma.budget.findMany({
      where: { idUser, startDate: { lte: to }, endDate: { gte: from } },
      include: { category: { include: { categoryType: true } } },
      orderBy: { idCategory: 'asc' }
    })

    return budgets.map((budget: budgetWithCategory) => toDomainBudget(budget))
  }

  /**
   * An existing budget of the same user and category whose window overlaps
   * the given one. Used to keep a category from being budgeted twice over
   * the same days, which would double count it on the screen.
   *
   * @param {number} idUser - Owner of the budgets.
   * @param {number} idCategory - Category being budgeted.
   * @param {Date} from - Start of the proposed window.
   * @param {Date} to - End of the proposed window.
   * @param {number | undefined} excludeId - Budget to ignore, when updating one.
   * @returns {Promise<Budget | null>} The clashing budget, or null.
   */
  public async findOverlapping (idUser: number, idCategory: number, from: Date, to: Date, excludeId?: number): Promise<Budget | null> {
    const budget: budgetWithCategory | null = await this.prisma.budget.findFirst({
      where: {
        idUser,
        idCategory,
        startDate: { lte: to },
        endDate: { gte: from },
        ...(excludeId !== undefined ? { id: { not: excludeId } } : {})
      },
      include: { category: { include: { categoryType: true } } }
    })

    return budget !== null ? toDomainBudget(budget) : null
  }

  /**
   * Stores a new budget.
   *
   * @param {Budget} budget - Budget to store.
   * @returns {Promise<Budget>} The stored budget.
   */
  public async create (budget: Budget): Promise<Budget> {
    const savedBudget: budgetWithCategory = await this.prisma.budget.create({
      data: {
        idUser: budget.idUser,
        idCategory: budget.idCategory,
        amount: budget.amount,
        startDate: budget.startDate,
        endDate: budget.endDate
      },
      include: { category: { include: { categoryType: true } } }
    })

    return toDomainBudget(savedBudget)
  }

  /**
   * Updates a budget.
   *
   * @param {number} id - Identifier of the budget.
   * @param {updateBudgetDTO} budget - Fields to change.
   * @returns {Promise<Budget>} The updated budget.
   */
  public async update (id: number, budget: updateBudgetDTO): Promise<Budget> {
    const updatedBudget: budgetWithCategory = await this.prisma.budget.update({
      where: { id },
      data: budget,
      include: { category: { include: { categoryType: true } } }
    })

    return toDomainBudget(updatedBudget)
  }

  /**
   * Removes a budget.
   *
   * @param {number} id - Identifier of the budget.
   * @returns {Promise<void>}
   */
  public async delete (id: number): Promise<void> {
    await this.prisma.budget.delete({ where: { id } })
  }
}
