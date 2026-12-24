/**
 * @file transaction.routes.ts
 * @description Routes for transactions, mounted at /_api/v/transaction.
 * @module Routes/Transaction
 */

// -Express imports
import { Router } from 'express'

// -Prisma client and repository imports
import prisma from '@infrastructure/database/prisma/prismaClient'
import { TransactionPFPrismaRepository } from '@infrastructure/repositories/prisma/transactionPF/transactionPFPrismaRepository'
import { AccountPrismaRepository } from '@infrastructure/repositories/prisma/account/accountPrismaRepository'

// -Controller's import
import { TransactionPFController } from '@presentation/controllers/transactionPF.controller'

// -Middleware's import
import { verifyAuth } from '@presentation/middlewares/jwt/verifyAuth'

// -Use Case's imports
import { CreateTransactionPFUseCase } from '@application/use-cases/TransactionPF/createcreateTransactionPFUseCase'
import { GetTransactionsPFUseCase } from '@application/use-cases/TransactionPF/getTransactionsPFUseCase'

// -Validation schema's imports
import { createTransactionPFSchema } from '@presentation/middlewares/validators/schemas/transactionPF/createTransactionPFValidation'
import { getTransactionsSchema } from '@presentation/middlewares/validators/schemas/transactionPF/getTransactionsValidation'
import { validateSchema } from '@presentation/middlewares/validators/validationMiddleware'
import { validateQuerySchema } from '@presentation/middlewares/validators/validationQueryMiddleware'

// Create an instance of the Express router
const router = Router()

// Create repository instances
const transactionPFPrismaRepository = new TransactionPFPrismaRepository(prisma)
const accountPrismaRepository = new AccountPrismaRepository(prisma)

// Create use case instances
const createTransactionPFUseCase = new CreateTransactionPFUseCase(transactionPFPrismaRepository, accountPrismaRepository)
const getTransactionsPFUseCase = new GetTransactionsPFUseCase(transactionPFPrismaRepository)

// Create controller instance
const transactionPFController = new TransactionPFController(createTransactionPFUseCase, getTransactionsPFUseCase)

router.get('/', verifyAuth, validateQuerySchema(getTransactionsSchema), transactionPFController.getTransactions.bind(transactionPFController))

router.post('/', verifyAuth, validateSchema(createTransactionPFSchema), transactionPFController.createTransactionPF.bind(transactionPFController))

// Export the configured router
export { router }
