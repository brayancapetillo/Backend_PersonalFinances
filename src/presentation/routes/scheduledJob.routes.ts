/**
 * @file scheduledJob.routes.ts
 * @description Routes for scheduled jobs, mounted at /_api/v/scheduledJob.
 * @module Routes/ScheduledJob
 */

// -Service's imports
import { MovementAccess } from '@application/services/movement/movementAccess'
import { ScheduledJobAccess } from '@application/services/scheduledJob/scheduledJobAccess'

// -Use case's imports
import { CreateScheduledJobUseCase } from '@application/use-cases/scheduledJob/createScheduledJobUseCase'
import { DeleteScheduledJobUseCase } from '@application/use-cases/scheduledJob/deleteScheduledJobUseCase'
import { GetScheduledJobsUseCase } from '@application/use-cases/scheduledJob/getScheduledJobsUseCase'
import { SetScheduledJobActiveUseCase } from '@application/use-cases/scheduledJob/setScheduledJobActiveUseCase'
import { UpdateScheduledJobUseCase } from '@application/use-cases/scheduledJob/updateScheduledJobUseCase'

// -Infrastructure's imports
import prisma from '@infrastructure/database/prisma/prismaClient'
import { AccountPrismaRepository } from '@infrastructure/repositories/prisma/account/accountPrismaRepository'
import { CategoryPrismaRepository } from '@infrastructure/repositories/prisma/category/categoryPrismaRepository'
import { ScheduledJobPrismaRepository } from '@infrastructure/repositories/prisma/scheduledJob/scheduledJobPrismaRepository'
import { TransactionTypePrismaRepository } from '@infrastructure/repositories/prisma/transactionType/transactionTypePrismaRepository'

// -Presentation's imports
import { ScheduledJobController } from '@presentation/controllers/scheduledJob.controller'
import { verifyAuth } from '@presentation/middlewares/jwt/verifyAuth'
import { saveScheduledJobSchema } from '@presentation/middlewares/validators/schemas/scheduledJob/saveScheduledJobValidation'
import { scheduledJobIdSchema } from '@presentation/middlewares/validators/schemas/scheduledJob/scheduledJobIdValidation'
import { setScheduledJobActiveSchema } from '@presentation/middlewares/validators/schemas/scheduledJob/setScheduledJobActiveValidation'
import { validateSchema } from '@presentation/middlewares/validators/validationMiddleware'
import { validateParamsSchema } from '@presentation/middlewares/validators/validationParamsMiddleware'

// -Express imports
import { Router } from 'express'

// Create an instance of the Express router
const router = Router()

const scheduledJobRepository = new ScheduledJobPrismaRepository(prisma)
const scheduledJobAccess = new ScheduledJobAccess(
  scheduledJobRepository,
  new MovementAccess(new AccountPrismaRepository(prisma), new CategoryPrismaRepository(prisma), new TransactionTypePrismaRepository(prisma))
)

const scheduledJobController = new ScheduledJobController(
  new GetScheduledJobsUseCase(scheduledJobRepository),
  new CreateScheduledJobUseCase(scheduledJobRepository, scheduledJobAccess),
  new UpdateScheduledJobUseCase(scheduledJobRepository, scheduledJobAccess),
  new SetScheduledJobActiveUseCase(scheduledJobRepository, scheduledJobAccess),
  new DeleteScheduledJobUseCase(scheduledJobRepository, scheduledJobAccess)
)

router.get('/', verifyAuth, scheduledJobController.getScheduledJobs.bind(scheduledJobController))

router.post('/', verifyAuth, validateSchema(saveScheduledJobSchema), scheduledJobController.createScheduledJob.bind(scheduledJobController))

router.put(
  '/:id',
  verifyAuth,
  validateParamsSchema(scheduledJobIdSchema),
  validateSchema(saveScheduledJobSchema),
  scheduledJobController.updateScheduledJob.bind(scheduledJobController)
)

router.put(
  '/:id/active',
  verifyAuth,
  validateParamsSchema(scheduledJobIdSchema),
  validateSchema(setScheduledJobActiveSchema),
  scheduledJobController.setScheduledJobActive.bind(scheduledJobController)
)

router.delete('/:id', verifyAuth, validateParamsSchema(scheduledJobIdSchema), scheduledJobController.deleteScheduledJob.bind(scheduledJobController))

export { router }
