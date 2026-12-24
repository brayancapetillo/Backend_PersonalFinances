/**
 * @file transactionType.routes.ts
 * @description Defines routes related to transaction type operations.
 */

// -Express imports
import { Router } from 'express'

// -Prisma imports
import prisma from '@infrastructure/database/prisma/prismaClient'

// -Repository's imports
import { TransactionTypePrismaRepository } from '@infrastructure/repositories/prisma/transactionType/transactionTypePrismaRepository'

// -Controller's imports
import { TransactionTypeController } from '@presentation/controllers/transactionType.controller'

// -Middleware's imports
import { verifyAuth } from '@presentation/middlewares/jwt/verifyAuth'

// -Use Case's imports
import { GetTransactionsTypeUseCase } from '@application/use-cases/transactionType/getTransactionsTypeUseCase'

// Create an instance of the Express router
const router = Router()

// Create an instance of the transaction type prisma repository
const transactionTypePrismaRepository = new TransactionTypePrismaRepository(prisma)

// Create an instance of the use case for transaction type
const getTransactionsTypeUseCase = new GetTransactionsTypeUseCase(transactionTypePrismaRepository)

// Create an instance of the transaction type controller
const transactionTypeController = new TransactionTypeController(getTransactionsTypeUseCase)

/**
 * @route GET /
 * @description Retrieves the list of transaction types.
 * @access Private - Requires authentication.
 * @middleware verifyAuth - Validates the authentication token.
 * @returns {successResponseOptions<TransactionType[]>} 200 - An array of transaction types.
 * @returns {errorResponse} 500 - Internal server error.
 */
router.get('/', verifyAuth, transactionTypeController.getTransactionsType.bind(transactionTypeController))

export { router }
