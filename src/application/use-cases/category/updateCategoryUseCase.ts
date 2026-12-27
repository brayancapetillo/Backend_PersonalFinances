/**
 * @file updateCategoryUseCase.ts
 * @description Changes a category of the user.
 * @module UseCases/Category
 */

// -DTO's import
import { saveCategoryDTO } from '@application/dtos/category/category.dto'

// -Entity's imports
import { Category } from '@domain/entities/category.entity'
import { CategoryType } from '@domain/entities/categoryType.entity'

// -Service's import
import { CategoryAccess } from '@application/services/category/categoryAccess'

// -Repository's import
import { CategoryPrismaRepository } from '@infrastructure/repositories/prisma/category/categoryPrismaRepository'

// -Constant's import
import { isIncomeCategoryType } from '@shared/constants/finance/categoryType'

// -Utility's import for HTTP responses and error handling
import { clientErrorStatusCodes } from '@shared/constants/http/clientErroStatusCode'
import { HttpError } from '@shared/utils/error/httpError'

/**
 * @class UpdateCategoryUseCase
 * @description Changes a category of the user.
 */
export class UpdateCategoryUseCase {
  constructor (
    private readonly categoryRepository: CategoryPrismaRepository,
    private readonly categoryAccess: CategoryAccess
  ) {}

  /**
   * The type says whether a movement adds or takes money. Turning an expense
   * into income would leave every balance it touched wrong, so a category in use
   * stays on its side.
   *
   * @param {number} id - Category to change.
   * @param {saveCategoryDTO} category - The new values.
   * @param {number} idUser - The caller, taken from the access token.
   * @returns {Promise<Category>}
   * @throws {HttpError} When it is not of the caller or the change is not possible.
   */
  public async execute (id: number, category: saveCategoryDTO, idUser: number): Promise<Category> {
    const current: Category = await this.categoryAccess.ownedCategory(id, idUser)
    const type: CategoryType = await this.categoryAccess.validate(category, idUser, id)

    if (isIncomeCategoryType(type.name) !== isIncomeCategoryType(current.categoryType?.name) && await this.categoryRepository.isUsed(id)) {
      throw new HttpError(clientErrorStatusCodes.CONFLICT, 'a category in use cannot change between income and expense')
    }

    return await this.categoryRepository.update(id, category)
  }
}
