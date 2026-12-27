/**
 * @file categoryAccess.ts
 * @description Checks shared by the use cases that write the categories of a user.
 * @module Services/Category
 */

// -DTO's import
import { saveCategoryDTO } from '@application/dtos/category/category.dto'

// -Entity's imports
import { Category } from '@domain/entities/category.entity'
import { CategoryType } from '@domain/entities/categoryType.entity'

// -Repository's imports
import { CategoryPrismaRepository } from '@infrastructure/repositories/prisma/category/categoryPrismaRepository'
import { CategoryTypePrismaRepository } from '@infrastructure/repositories/prisma/categoryType/categoryTypePrismaRepository'

// -Utility's import for HTTP responses and error handling
import { clientErrorStatusCodes } from '@shared/constants/http/clientErroStatusCode'
import { HttpError } from '@shared/utils/error/httpError'

/**
 * @class CategoryAccess
 * @description Guards the categories of a user. The shared ones are read only.
 */
export class CategoryAccess {
  constructor (
    private readonly categoryRepository: CategoryPrismaRepository,
    private readonly categoryTypeRepository: CategoryTypePrismaRepository
  ) {}

  /**
   * A category, as long as the caller created it.
   *
   * @param {number} id - Category to read.
   * @param {number} idUser - The caller, taken from the access token.
   * @returns {Promise<Category>}
   * @throws {HttpError} When it does not exist, is shared or belongs to somebody else.
   */
  public async ownedCategory (id: number, idUser: number): Promise<Category> {
    const category: Category | null = await this.categoryRepository.findById(id)

    if (category === null) throw new HttpError(clientErrorStatusCodes.NOT_FOUND, 'category not found')
    if (category.idUser !== idUser) throw new HttpError(clientErrorStatusCodes.FORBIDDEN, 'the category does not belong to the authenticated user')

    return category
  }

  /**
   * Checks the type and the name of a category about to be saved.
   *
   * @param {saveCategoryDTO} category - Its values.
   * @param {number} idUser - The caller, taken from the access token.
   * @param {number} id - Category being changed; none when it is new.
   * @returns {Promise<CategoryType>} Its type.
   * @throws {HttpError} When the type does not exist or the name is taken.
   */
  public async validate (category: saveCategoryDTO, idUser: number, id?: number): Promise<CategoryType> {
    const types: CategoryType[] = await this.categoryTypeRepository.getCategoriesType()
    const type: CategoryType | undefined = types.find((item: CategoryType) => item.id === category.idCategoryType)
    if (type === undefined) throw new HttpError(clientErrorStatusCodes.NOT_FOUND, 'category type not found')

    const name: string = category.name.toLowerCase()
    const categories: Category[] = await this.categoryRepository.getCategories(idUser)
    if (categories.some((item: Category) => item.idUser === idUser && item.id !== id && item.name.toLowerCase() === name)) {
      throw new HttpError(clientErrorStatusCodes.CONFLICT, 'a category with that name already exists')
    }

    return type
  }
}
