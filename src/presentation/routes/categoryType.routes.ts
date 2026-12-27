/**
 * @file categoryType.routes.ts
 * @description Defines routes related to category type operations.
 */

// -Express imports
import { Router } from 'express'

// -Prisma imports
import prisma from '@infrastructure/database/prisma/prismaClient'

// -Repository's imports
import { CategoryTypePrismaRepository } from '@infrastructure/repositories/prisma/categoryType/categoryTypePrismaRepository'

// -Controller's imports
import { CategoryTypeController } from '@presentation/controllers/categoryType.controller'

// -Middleware's imports
import { verifyAuth } from '@presentation/middlewares/jwt/verifyAuth'

// -Use Case's imports
import { GetCategoriesTypeUseCase } from '@application/use-cases/categoryType/getCategoriesTypeUseCase'

// Create an instance of the Express router
const router = Router()

// Create an instance of the category type prisma repository
const categoryTypePrismaRepository = new CategoryTypePrismaRepository(prisma)

// Create an instance of the use case for category type
const getCategoriesTypeUseCase = new GetCategoriesTypeUseCase(categoryTypePrismaRepository)

// Create an instance of the category type controller
const categoryTypeController = new CategoryTypeController(getCategoriesTypeUseCase)

/**
 * @route GET /
 * @description Retrieves the list of category types.
 * @access Private - Requires authentication.
 * @middleware verifyAuth - Validates the authentication token.
 * @returns {successResponseOptions<CategoryType[]>} 200 - An array of category types.
 * @returns {errorResponse} 500 - Internal server error.
 */
router.get('/', verifyAuth, categoryTypeController.getCategoriesType.bind(categoryTypeController))

export { router }
