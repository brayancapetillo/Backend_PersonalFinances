/**
 * @file budgetRepository.ts
 * @description This interface defines the contract for budget repository operations.
 * It includes retrieval by user and period, overlap detection and CRUD operations.
 *
 * @module Repositories/Budget
 */

// -DTO's import
import { updateBudgetDTO } from '@application/dtos/budget/budget.dto'

// -Entity's import
import { Budget } from '@domain/entities/budget.entity'

/**
 * @interface IBudgetRepository
 * @description Defines the methods required for the budget repository.
 */
export interface IBudgetRepository {
  findById: (id: number) => Promise<Budget | null>
  findByUserInRange: (idUser: number, from: Date, to: Date) => Promise<Budget[]>
  findOverlapping: (idUser: number, idCategory: number, from: Date, to: Date, excludeId?: number) => Promise<Budget | null>
  create: (budget: Budget) => Promise<Budget>
  update: (id: number, budget: updateBudgetDTO) => Promise<Budget>
  delete: (id: number) => Promise<void>
}
