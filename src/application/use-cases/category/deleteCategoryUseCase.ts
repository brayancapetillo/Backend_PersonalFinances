/**
 * @file deleteCategoryUseCase.ts
 * @description Deletes a category of the user that nothing uses.
 * @module UseCases/Category
 */

// -Service's import
import { CategoryAccess } from '@application/services/category/categoryAccess'

// -Repository's import
import { CategoryPrismaRepository } from '@infrastructure/repositories/prisma/category/categoryPrismaRepository'

// -Utility's import for HTTP responses and error handling
import { clientErrorStatusCodes } from '@shared/constants/http/clientErroStatusCode'
import { HttpError } from '@shared/utils/error/httpError'

/**
 * @class DeleteCategoryUseCase
 * @description Deletes a category of the user that nothing uses.
 */
export class DeleteCategoryUseCase {
  constructor (
    private readonly categoryRepository: CategoryPrismaRepository,
    private readonly categoryAccess: CategoryAccess
  ) {}

  /**
   * @param {number} id - Category to delete.
   * @param {number} idUser - The caller, taken from the access token.
   * @returns {Promise<void>}
   * @throws {HttpError} When it is not of the caller or something uses it.
   */
  public async execute (id: number, idUser: number): Promise<void> {
    await this.categoryAccess.ownedCategory(id, idUser)
    if (await this.categoryRepository.isUsed(id)) throw new HttpError(clientErrorStatusCodes.CONFLICT, 'the category is in use')

    await this.categoryRepository.delete(id)
  }
}
