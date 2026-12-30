// -Use case's imports
import { ContributeGoalUseCase } from '@application/use-cases/goal/contributeGoalUseCase'
import { CreateGoalUseCase } from '@application/use-cases/goal/createGoalUseCase'
import { DeleteGoalMovementUseCase } from '@application/use-cases/goal/deleteGoalMovementUseCase'
import { DeleteGoalUseCase } from '@application/use-cases/goal/deleteGoalUseCase'
import { GetGoalsUseCase } from '@application/use-cases/goal/getGoalsUseCase'
import { UpdateGoalMovementUseCase } from '@application/use-cases/goal/updateGoalMovementUseCase'
import { UpdateGoalUseCase } from '@application/use-cases/goal/updateGoalUseCase'

// -Service's import
import { GoalAccess } from '@application/services/goal/goalAccess'

// -Infrastructure's imports
import prisma from '@infrastructure/database/prisma/prismaClient'
import { AccountPrismaRepository } from '@infrastructure/repositories/prisma/account/accountPrismaRepository'
import { GoalPrismaRepository } from '@infrastructure/repositories/prisma/goal/goalPrismaRepository'

// -Presentation's imports
import { GoalController } from '@presentation/controllers/goal.controller'
import { verifyAuth } from '@presentation/middlewares/jwt/verifyAuth'
import { contributeGoalSchema } from '@presentation/middlewares/validators/schemas/goal/contributeGoalValidation'
import { createGoalSchema } from '@presentation/middlewares/validators/schemas/goal/createGoalValidation'
import { goalMovementIdSchema } from '@presentation/middlewares/validators/schemas/goal/goalMovementIdValidation'
import { goalIdSchema } from '@presentation/middlewares/validators/schemas/goal/goalIdValidation'
import { updateGoalSchema } from '@presentation/middlewares/validators/schemas/goal/updateGoalValidation'
import { validateSchema } from '@presentation/middlewares/validators/validationMiddleware'
import { validateParamsSchema } from '@presentation/middlewares/validators/validationParamsMiddleware'

// -Express imports
import { Router } from 'express'

// Create an instance of the Express router
const router = Router()

const goalPrismaRepository = new GoalPrismaRepository(prisma)
const goalAccess = new GoalAccess(goalPrismaRepository, new AccountPrismaRepository(prisma))

const getGoalsUseCase = new GetGoalsUseCase(goalPrismaRepository)
const createGoalUseCase = new CreateGoalUseCase(goalPrismaRepository, goalAccess)
const updateGoalUseCase = new UpdateGoalUseCase(goalPrismaRepository, goalAccess)
const deleteGoalUseCase = new DeleteGoalUseCase(goalPrismaRepository, goalAccess)
const contributeGoalUseCase = new ContributeGoalUseCase(goalPrismaRepository, goalAccess)

const goalController = new GoalController(
  getGoalsUseCase,
  createGoalUseCase,
  updateGoalUseCase,
  deleteGoalUseCase,
  contributeGoalUseCase,
  new UpdateGoalMovementUseCase(goalPrismaRepository, goalAccess),
  new DeleteGoalMovementUseCase(goalPrismaRepository, goalAccess)
)

router.get('/', verifyAuth, goalController.getGoals.bind(goalController))

router.post('/', verifyAuth, validateSchema(createGoalSchema), goalController.createGoal.bind(goalController))

router.put('/:id', verifyAuth, validateParamsSchema(goalIdSchema), validateSchema(updateGoalSchema), goalController.updateGoal.bind(goalController))

router.post(
  '/:id/contribution',
  verifyAuth,
  validateParamsSchema(goalIdSchema),
  validateSchema(contributeGoalSchema),
  goalController.contributeGoal.bind(goalController)
)

router.delete('/:id', verifyAuth, validateParamsSchema(goalIdSchema), goalController.deleteGoal.bind(goalController))

/**
 * @route PUT /:id/contribution/:idMovement
 * @description Corrects a movement of a goal.
 * @access Private - Requires authentication.
 */
router.put(
  '/:id/contribution/:idMovement',
  verifyAuth,
  validateParamsSchema(goalMovementIdSchema),
  validateSchema(contributeGoalSchema),
  goalController.updateGoalMovement.bind(goalController)
)

/**
 * @route DELETE /:id/contribution/:idMovement
 * @description Removes a movement of a goal.
 * @access Private - Requires authentication.
 */
router.delete(
  '/:id/contribution/:idMovement',
  verifyAuth,
  validateParamsSchema(goalMovementIdSchema),
  goalController.deleteGoalMovement.bind(goalController)
)

export { router }
