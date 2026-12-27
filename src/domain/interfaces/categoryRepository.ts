// -DTO's import
import { saveCategoryDTO } from '@application/dtos/category/category.dto'

// -Entity's import
import { Category } from '@domain/entities/category.entity'

/**
 * @interface ICategoryRepository
 * @description Defines the methods required for the category repository.
 */
export interface ICategoryRepository {
  /** The shared categories and the ones of a user, with their type. */
  getCategories: (idUser: number) => Promise<Category[]>
  /** A category with its type, or null when it does not exist. */
  findById: (id: number) => Promise<Category | null>
  create: (idUser: number, category: saveCategoryDTO) => Promise<Category>
  update: (id: number, category: saveCategoryDTO) => Promise<Category>
  delete: (id: number) => Promise<void>
  /** Whether a transaction, a budget, a scheduled job or a purchase in installments points at it. */
  isUsed: (id: number) => Promise<boolean>
}
