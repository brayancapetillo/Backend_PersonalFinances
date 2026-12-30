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
import { CategoryPrismaRepository } from '@infrastructure/repositories/prisma/category/categoryPrismaRepository'
import { ReceiptPrismaRepository } from '@infrastructure/repositories/prisma/receipt/receiptPrismaRepository'
import { TransferPrismaRepository } from '@infrastructure/repositories/prisma/transfer/transferPrismaRepository'
import { TransactionTypePrismaRepository } from '@infrastructure/repositories/prisma/transactionType/transactionTypePrismaRepository'

// -Controller's import
import { TransactionPFController } from '@presentation/controllers/transactionPF.controller'

// -Middleware's import
import { verifyAuth } from '@presentation/middlewares/jwt/verifyAuth'

// -Service's import
import { MovementAccess } from '@application/services/movement/movementAccess'

// -Use Case's imports
import { CreateTransactionPFUseCase } from '@application/use-cases/TransactionPF/createcreateTransactionPFUseCase'
import { DeleteTransactionPFUseCase } from '@application/use-cases/TransactionPF/deleteTransactionPFUseCase'
import { GetConceptsUseCase } from '@application/use-cases/TransactionPF/getConceptsUseCase'
import { GetTransactionsPFUseCase } from '@application/use-cases/TransactionPF/getTransactionsPFUseCase'
import { ImportTransactionsUseCase } from '@application/use-cases/TransactionPF/importTransactionsUseCase'
import { PreviewImportUseCase } from '@application/use-cases/TransactionPF/previewImportUseCase'
import { ReceiptUseCase } from '@application/use-cases/receipt/receiptUseCase'
import { RenameConceptUseCase } from '@application/use-cases/TransactionPF/renameConceptUseCase'
import { UpdateTransactionPFUseCase } from '@application/use-cases/TransactionPF/updateTransactionPFUseCase'

// -Validation schema's imports
import { createTransactionPFSchema } from '@presentation/middlewares/validators/schemas/transactionPF/createTransactionPFValidation'
import { getTransactionsSchema } from '@presentation/middlewares/validators/schemas/transactionPF/getTransactionsValidation'
import { importTransactionsSchema, previewImportSchema } from '@presentation/middlewares/validators/schemas/transactionPF/importTransactionsValidation'
import { receiptSchema } from '@presentation/middlewares/validators/schemas/transactionPF/receiptValidation'
import { renameConceptSchema } from '@presentation/middlewares/validators/schemas/transactionPF/renameConceptValidation'
import { recordIdSchema } from '@presentation/middlewares/validators/schemas/shared/recordIdValidation'
import { validateSchema } from '@presentation/middlewares/validators/validationMiddleware'
import { validateParamsSchema } from '@presentation/middlewares/validators/validationParamsMiddleware'
import { validateQuerySchema } from '@presentation/middlewares/validators/validationQueryMiddleware'

// Create an instance of the Express router
const router = Router()

// Create repository instance
const transactionPFPrismaRepository = new TransactionPFPrismaRepository(prisma)

// Create the service that checks what a movement points at
const movementAccess = new MovementAccess(
  new AccountPrismaRepository(prisma),
  new CategoryPrismaRepository(prisma),
  new TransactionTypePrismaRepository(prisma)
)

// Create use case instances
const createTransactionPFUseCase = new CreateTransactionPFUseCase(transactionPFPrismaRepository, movementAccess)
const getTransactionsPFUseCase = new GetTransactionsPFUseCase(transactionPFPrismaRepository)
const updateTransactionPFUseCase = new UpdateTransactionPFUseCase(transactionPFPrismaRepository, movementAccess)
const deleteTransactionPFUseCase = new DeleteTransactionPFUseCase(transactionPFPrismaRepository)

// Create controller instance
const transactionPFController = new TransactionPFController(
  createTransactionPFUseCase,
  getTransactionsPFUseCase,
  updateTransactionPFUseCase,
  deleteTransactionPFUseCase,
  new PreviewImportUseCase(transactionPFPrismaRepository, new TransferPrismaRepository(prisma), movementAccess),
  new ImportTransactionsUseCase(transactionPFPrismaRepository, movementAccess),
  new ReceiptUseCase(new ReceiptPrismaRepository(prisma), transactionPFPrismaRepository),
  new GetConceptsUseCase(transactionPFPrismaRepository),
  new RenameConceptUseCase(transactionPFPrismaRepository)
)

router.get('/', verifyAuth, validateQuerySchema(getTransactionsSchema), transactionPFController.getTransactions.bind(transactionPFController))

router.post('/', verifyAuth, validateSchema(createTransactionPFSchema), transactionPFController.createTransactionPF.bind(transactionPFController))

/**
 * @route GET /concept
 * @description Concepts the signed in user has written, the most used first.
 * @access Private - Requires authentication.
 */
router.get('/concept', verifyAuth, transactionPFController.getConcepts.bind(transactionPFController))

/**
 * @route PUT /concept
 * @description Renames a concept of a category, or joins several under one name.
 * @access Private - Requires authentication.
 */
router.put('/concept', verifyAuth, validateSchema(renameConceptSchema), transactionPFController.renameConcept.bind(transactionPFController))

// The body is the same one that creates it: editing sends the whole transaction
router.put(
  '/:id',
  verifyAuth,
  validateParamsSchema(recordIdSchema),
  validateSchema(createTransactionPFSchema),
  transactionPFController.updateTransactionPF.bind(transactionPFController)
)

router.delete('/:id', verifyAuth, validateParamsSchema(recordIdSchema), transactionPFController.deleteTransactionPF.bind(transactionPFController))

// Export the configured router
/**
 * @route POST /import/preview
 * @description Compares a bank statement with what the account already has.
 * @access Private - Requires authentication.
 */
router.post('/import/preview', verifyAuth, validateSchema(previewImportSchema), transactionPFController.previewImport.bind(transactionPFController))

/**
 * @route POST /import
 * @description Registers the lines of a bank statement, all of them or none.
 * @access Private - Requires authentication.
 */
router.post('/import', verifyAuth, validateSchema(importTransactionsSchema), transactionPFController.importTransactions.bind(transactionPFController))

/**
 * @route GET /:id/receipt
 * @description Photo of the receipt of a transaction.
 * @access Private - Requires authentication.
 */
router.get('/:id/receipt', verifyAuth, validateParamsSchema(recordIdSchema), transactionPFController.getReceipt.bind(transactionPFController))

/**
 * @route PUT /:id/receipt
 * @description Stores the photo of the receipt of a transaction.
 * @access Private - Requires authentication.
 */
router.put('/:id/receipt', verifyAuth, validateParamsSchema(recordIdSchema), validateSchema(receiptSchema), transactionPFController.saveReceipt.bind(transactionPFController))

/**
 * @route DELETE /:id/receipt
 * @description Removes the photo of the receipt of a transaction.
 * @access Private - Requires authentication.
 */
router.delete('/:id/receipt', verifyAuth, validateParamsSchema(recordIdSchema), transactionPFController.deleteReceipt.bind(transactionPFController))

export { router }
