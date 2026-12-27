/**
 * @file category.routes.ts
 * @description Defines routes related to category operations.
 */

// -Express imports
import { Router } from 'express'

// -Prisma imports
import prisma from '@infrastructure/database/prisma/prismaClient'

// -Repository's imports
import { CategoryPrismaRepository } from '@infrastructure/repositories/prisma/category/categoryPrismaRepository'
import { CategoryTypePrismaRepository } from '@infrastructure/repositories/prisma/categoryType/categoryTypePrismaRepository'

// -Controller's imports
import { CategoryController } from '@presentation/controllers/category.controller'

// -Middleware's imports
import { verifyAuth } from '@presentation/middlewares/jwt/verifyAuth'

// -Use Case's imports
import { CategoryAccess } from '@application/services/category/categoryAccess'
import { CreateCategoryUseCase } from '@application/use-cases/category/createCategoryUseCase'
import { DeleteCategoryUseCase } from '@application/use-cases/category/deleteCategoryUseCase'
import { GetCategoriesUseCase } from '@application/use-cases/category/getCategoriesUseCase'
import { UpdateCategoryUseCase } from '@application/use-cases/category/updateCategoryUseCase'

// -Validation schema's imports
import { saveCategorySchema } from '@presentation/middlewares/validators/schemas/category/saveCategoryValidation'
import { recordIdSchema } from '@presentation/middlewares/validators/schemas/shared/recordIdValidation'
import { validateSchema } from '@presentation/middlewares/validators/validationMiddleware'
import { validateParamsSchema } from '@presentation/middlewares/validators/validationParamsMiddleware'

// Create an instance of the Express router
const router = Router()

// Create an instance of the category prisma repository
const categoryPrismaRepository = new CategoryPrismaRepository(prisma)
const categoryAccess = new CategoryAccess(categoryPrismaRepository, new CategoryTypePrismaRepository(prisma))

// Create an instance of the use case for category
const getCategoriesUseCase = new GetCategoriesUseCase(categoryPrismaRepository)

// Create an instance of the category controller
const categoryController = new CategoryController(
  getCategoriesUseCase,
  new CreateCategoryUseCase(categoryPrismaRepository, categoryAccess),
  new UpdateCategoryUseCase(categoryPrismaRepository, categoryAccess),
  new DeleteCategoryUseCase(categoryPrismaRepository, categoryAccess)
)

/**
 * @route GET /
 * @description Retrieves the list of categories.
 * @access Private - Requires authentication.
 * @middleware verifyAuth - Validates the authentication token.
 * @returns {successResponseOptions<Category[]>} 200 - An array of categories.
 * @returns {errorResponse} 500 - Internal server error.
 */
router.get('/', verifyAuth, categoryController.getCategories.bind(categoryController))

/**
 * @route POST /
 * @description Creates a category of the user.
 * @access Private - Requires authentication.
 */
router.post('/', verifyAuth, validateSchema(saveCategorySchema), categoryController.createCategory.bind(categoryController))

/**
 * @route PUT /:id
 * @description Changes a category of the user.
 * @access Private - Requires authentication.
 */
router.put(
  '/:id',
  verifyAuth,
  validateParamsSchema(recordIdSchema),
  validateSchema(saveCategorySchema),
  categoryController.updateCategory.bind(categoryController)
)

/**
 * @route DELETE /:id
 * @description Deletes a category of the user that nothing uses.
 * @access Private - Requires authentication.
 */
router.delete('/:id', verifyAuth, validateParamsSchema(recordIdSchema), categoryController.deleteCategory.bind(categoryController))

export { router }
