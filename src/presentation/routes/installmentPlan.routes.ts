/**
 * @file installmentPlan.routes.ts
 * @description Defines the routes of the purchases in installments.
 */

// -Express imports
import { Router } from 'express'

// -Prisma imports
import prisma from '@infrastructure/database/prisma/prismaClient'

// -Repository's imports
import { AccountPrismaRepository } from '@infrastructure/repositories/prisma/account/accountPrismaRepository'
import { CategoryPrismaRepository } from '@infrastructure/repositories/prisma/category/categoryPrismaRepository'
import { InstallmentPlanPrismaRepository } from '@infrastructure/repositories/prisma/installmentPlan/installmentPlanPrismaRepository'
import { TransactionTypePrismaRepository } from '@infrastructure/repositories/prisma/transactionType/transactionTypePrismaRepository'

// -Service's import
import { MovementAccess } from '@application/services/movement/movementAccess'

// -Use Case's imports
import { ChargeDuePlansUseCase } from '@application/use-cases/installmentPlan/chargeDuePlansUseCase'
import { CreateInstallmentPlanUseCase } from '@application/use-cases/installmentPlan/createInstallmentPlanUseCase'
import { DeleteInstallmentPlanUseCase } from '@application/use-cases/installmentPlan/deleteInstallmentPlanUseCase'
import { GetInstallmentPlansUseCase } from '@application/use-cases/installmentPlan/getInstallmentPlansUseCase'

// -Controller's import
import { InstallmentPlanController } from '@presentation/controllers/installmentPlan.controller'

// -Middleware's imports
import { verifyAuth } from '@presentation/middlewares/jwt/verifyAuth'
import { createInstallmentPlanSchema } from '@presentation/middlewares/validators/schemas/installmentPlan/createInstallmentPlanValidation'
import { recordIdSchema } from '@presentation/middlewares/validators/schemas/shared/recordIdValidation'
import { validateSchema } from '@presentation/middlewares/validators/validationMiddleware'
import { validateParamsSchema } from '@presentation/middlewares/validators/validationParamsMiddleware'

const router = Router()

const planRepository = new InstallmentPlanPrismaRepository(prisma)
const movementAccess = new MovementAccess(
  new AccountPrismaRepository(prisma),
  new CategoryPrismaRepository(prisma),
  new TransactionTypePrismaRepository(prisma)
)

const installmentPlanController = new InstallmentPlanController(
  new GetInstallmentPlansUseCase(planRepository),
  new CreateInstallmentPlanUseCase(planRepository, movementAccess, new ChargeDuePlansUseCase(planRepository)),
  new DeleteInstallmentPlanUseCase(planRepository)
)

/**
 * @route GET /
 * @description Purchases in installments of the user.
 * @access Private - Requires authentication.
 */
router.get('/', verifyAuth, installmentPlanController.getInstallmentPlans.bind(installmentPlanController))

/**
 * @route POST /
 * @description Registers a purchase and the installments that are already due.
 * @access Private - Requires authentication.
 */
router.post('/', verifyAuth, validateSchema(createInstallmentPlanSchema), installmentPlanController.createInstallmentPlan.bind(installmentPlanController))

/**
 * @route DELETE /:id
 * @description Removes a purchase, its installments and what it added to the debt.
 * @access Private - Requires authentication.
 */
router.delete('/:id', verifyAuth, validateParamsSchema(recordIdSchema), installmentPlanController.deleteInstallmentPlan.bind(installmentPlanController))

export { router }
