/**
 * @file createCategoryUseCase.ts
 * @description Creates a category that only its user sees.
 * @module UseCases/Category
 */

// -DTO's import
import { saveCategoryDTO } from '@application/dtos/category/category.dto'

// -Entity's import
import { Category } from '@domain/entities/category.entity'

// -Service's import
import { CategoryAccess } from '@application/services/category/categoryAccess'

// -Repository's import
import { CategoryPrismaRepository } from '@infrastructure/repositories/prisma/category/categoryPrismaRepository'

/**
 * @class CreateCategoryUseCase
 * @description Creates a category that only its user sees.
 */
export class CreateCategoryUseCase {
  constructor (
    private readonly categoryRepository: CategoryPrismaRepository,
    private readonly categoryAccess: CategoryAccess
  ) {}

  /**
   * @param {saveCategoryDTO} category - What the user decided.
   * @param {number} idUser - The caller, taken from the access token.
   * @returns {Promise<Category>}
   * @throws {HttpError} When the type does not exist or the name is taken.
   */
  public async execute (category: saveCategoryDTO, idUser: number): Promise<Category> {
    await this.categoryAccess.validate(category, idUser)

    return await this.categoryRepository.create(idUser, category)
  }
}
