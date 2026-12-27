/**
 * @file transfer.routes.ts
 * @description Routes for transfers between own accounts, mounted at /_api/v/transfer.
 * @module Routes/Transfer
 */

// -Service's import
import { MovementAccess } from '@application/services/movement/movementAccess'

// -Use case's imports
import { CreateTransferUseCase } from '@application/use-cases/transfer/createTransferUseCase'
import { DeleteTransferUseCase } from '@application/use-cases/transfer/deleteTransferUseCase'
import { GetTransfersUseCase } from '@application/use-cases/transfer/getTransfersUseCase'

// -Infrastructure's imports
import prisma from '@infrastructure/database/prisma/prismaClient'
import { AccountPrismaRepository } from '@infrastructure/repositories/prisma/account/accountPrismaRepository'
import { CategoryPrismaRepository } from '@infrastructure/repositories/prisma/category/categoryPrismaRepository'
import { TransactionTypePrismaRepository } from '@infrastructure/repositories/prisma/transactionType/transactionTypePrismaRepository'
import { TransferPrismaRepository } from '@infrastructure/repositories/prisma/transfer/transferPrismaRepository'

// -Presentation's imports
import { TransferController } from '@presentation/controllers/transfer.controller'
import { verifyAuth } from '@presentation/middlewares/jwt/verifyAuth'
import { recordIdSchema } from '@presentation/middlewares/validators/schemas/shared/recordIdValidation'
import { getTransactionsSchema } from '@presentation/middlewares/validators/schemas/transactionPF/getTransactionsValidation'
import { createTransferSchema } from '@presentation/middlewares/validators/schemas/transfer/createTransferValidation'
import { validateSchema } from '@presentation/middlewares/validators/validationMiddleware'
import { validateParamsSchema } from '@presentation/middlewares/validators/validationParamsMiddleware'
import { validateQuerySchema } from '@presentation/middlewares/validators/validationQueryMiddleware'

// -Express imports
import { Router } from 'express'

// Create an instance of the Express router
const router = Router()

const transferRepository = new TransferPrismaRepository(prisma)
const movementAccess = new MovementAccess(
  new AccountPrismaRepository(prisma),
  new CategoryPrismaRepository(prisma),
  new TransactionTypePrismaRepository(prisma)
)

const transferController = new TransferController(
  new GetTransfersUseCase(transferRepository),
  new CreateTransferUseCase(transferRepository, movementAccess),
  new DeleteTransferUseCase(transferRepository)
)

// The filters are the ones of the transactions: both lists are read together
router.get('/', verifyAuth, validateQuerySchema(getTransactionsSchema), transferController.getTransfers.bind(transferController))

router.post('/', verifyAuth, validateSchema(createTransferSchema), transferController.createTransfer.bind(transferController))

router.delete('/:id', verifyAuth, validateParamsSchema(recordIdSchema), transferController.deleteTransfer.bind(transferController))

export { router }
