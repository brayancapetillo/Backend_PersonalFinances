/**
 * @file summary.routes.ts
 * @description Routes for the dashboard summary, mounted at /_api/v/summary.
 * @module Routes/Summary
 */

// -Express imports
import { Router } from 'express'

// -Prisma client and repository imports
import prisma from '@infrastructure/database/prisma/prismaClient'
import { ScheduledJobPrismaRepository } from '@infrastructure/repositories/prisma/scheduledJob/scheduledJobPrismaRepository'
import { TransactionPFPrismaRepository } from '@infrastructure/repositories/prisma/transactionPF/transactionPFPrismaRepository'
import { UserPFPrismaRepository } from '@infrastructure/repositories/prisma/userPF/userPFPrismaRepository'

// -Controller's import
import { SummaryController } from '@presentation/controllers/summary.controller'

// -Middleware's import
import { verifyAuth } from '@presentation/middlewares/jwt/verifyAuth'

// -Use Case's import
import { GetSummaryUseCase } from '@application/use-cases/summary/getSummaryUseCase'
import { ProjectBalanceUseCase } from '@application/use-cases/summary/projectBalanceUseCase'

// -Validation schema's imports
import { getSummarySchema } from '@presentation/middlewares/validators/schemas/summary/getSummaryValidation'
import { validateQuerySchema } from '@presentation/middlewares/validators/validationQueryMiddleware'

// Create an instance of the Express router
const router = Router()

// Create repository instance
const transactionPFPrismaRepository = new TransactionPFPrismaRepository(prisma)

// Create use case instance
const getSummaryUseCase = new GetSummaryUseCase(transactionPFPrismaRepository)

// Create controller instance
const summaryController = new SummaryController(
  getSummaryUseCase,
  new ProjectBalanceUseCase(new UserPFPrismaRepository(prisma), new ScheduledJobPrismaRepository(prisma))
)

router.get('/', verifyAuth, validateQuerySchema(getSummarySchema), summaryController.getSummary.bind(summaryController))

// Export the configured router
/**
 * @route GET /projection
 * @description Balance at the end of the month, from the scheduled movements.
 * @access Private - Requires authentication.
 */
router.get('/projection', verifyAuth, summaryController.getProjection.bind(summaryController))

export { router }
