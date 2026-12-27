/**
 * @file category.controller.ts
 * @description Controller for handling category-related operations such as retrieving the list of categories.
 * This controller interacts with the respective use cases to perform the necessary business logic and send responses to the client.
 *
 * @module Controller/Category
 */

// -Library and tool imports
import { Request, Response } from 'express'

// -DTO's import
import { saveCategoryDTO } from '@application/dtos/category/category.dto'

// -Entity's import
import { Category } from '@domain/entities/category.entity'

// -Use Case's import
import { CreateCategoryUseCase } from '@application/use-cases/category/createCategoryUseCase'
import { DeleteCategoryUseCase } from '@application/use-cases/category/deleteCategoryUseCase'
import { GetCategoriesUseCase } from '@application/use-cases/category/getCategoriesUseCase'
import { UpdateCategoryUseCase } from '@application/use-cases/category/updateCategoryUseCase'

// -Utility imports for HTTP responses and error handling
import { successStatusCodes } from '@shared/constants/http/successStatusCode'
import { successResponseHttp } from '@shared/utils/successResponseHttp'
import { errorResponseHttp } from '@shared/utils/errorResponseHttp'
import { authenticatedUserId } from '@shared/utils/request/authenticatedUserId'

/**
 * CategoryController class handles the category-related processes.
 * It contains methods for retrieving category entities.
 */
export class CategoryController {
  /**
   * @param {GetCategoriesUseCase} getCategoriesUseCase - Lists the categories the user can choose.
   * @param {CreateCategoryUseCase} createCategoryUseCase - Creates one of their own.
   * @param {UpdateCategoryUseCase} updateCategoryUseCase - Changes one of their own.
   * @param {DeleteCategoryUseCase} deleteCategoryUseCase - Deletes one of their own.
   */
  constructor (
    private readonly getCategoriesUseCase: GetCategoriesUseCase,
    private readonly createCategoryUseCase: CreateCategoryUseCase,
    private readonly updateCategoryUseCase: UpdateCategoryUseCase,
    private readonly deleteCategoryUseCase: DeleteCategoryUseCase
  ) {}

  /**
   * Handles requests to retrieve the list of categories.
   *
   * @param {Request} req - The HTTP request object.
   * @param {Response} res - The HTTP response object to send the result.
   */
  public async getCategories (req: Request, res: Response): Promise<void> {
    try {
      const getCategories: Category[] = await this.getCategoriesUseCase.execute(authenticatedUserId(req))

      successResponseHttp<Category[]>(res, { statusCode: successStatusCodes.OK, data: getCategories, message: 'return all categories' })
    } catch (error: any) {
      void errorResponseHttp(res, error)
    }
  }

  /**
   * Creates a category of the signed in user.
   *
   * @param {Request} req - Carries the category in the body.
   * @param {Response} res - The HTTP response.
   */
  public async createCategory (req: Request, res: Response): Promise<void> {
    try {
      const category: Category = await this.createCategoryUseCase.execute(this.categoryFrom(req), authenticatedUserId(req))

      successResponseHttp<Category>(res, { statusCode: successStatusCodes.CREATED, data: category, message: 'category successfully created' })
    } catch (error: any) {
      void errorResponseHttp(res, error)
    }
  }

  /**
   * Changes a category of the signed in user.
   *
   * @param {Request} req - Carries the identifier in the route and the category in the body.
   * @param {Response} res - The HTTP response.
   */
  public async updateCategory (req: Request, res: Response): Promise<void> {
    try {
      const category: Category = await this.updateCategoryUseCase.execute(Number(req.params.id), this.categoryFrom(req), authenticatedUserId(req))

      successResponseHttp<Category>(res, { statusCode: successStatusCodes.OK, data: category, message: 'category successfully updated' })
    } catch (error: any) {
      void errorResponseHttp(res, error)
    }
  }

  /**
   * Deletes a category of the signed in user.
   *
   * @param {Request} req - Carries the identifier in the route.
   * @param {Response} res - The HTTP response.
   */
  public async deleteCategory (req: Request, res: Response): Promise<void> {
    try {
      const id: number = Number(req.params.id)
      await this.deleteCategoryUseCase.execute(id, authenticatedUserId(req))

      successResponseHttp<number>(res, { statusCode: successStatusCodes.NO_CONTENT, data: id, message: 'category successfully deleted' })
    } catch (error: any) {
      void errorResponseHttp(res, error)
    }
  }

  /**
   * The category of a request, field by field: whatever else it carried is left out.
   *
   * @private
   * @param {Request} req - The request, already validated.
   * @returns {saveCategoryDTO}
   */
  private categoryFrom (req: Request): saveCategoryDTO {
    return { name: String(req.body.name).trim(), idCategoryType: Number(req.body.idCategoryType) }
  }
}
