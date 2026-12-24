// -Use case's imports
import { ContributeGoalUseCase } from '@application/use-cases/goal/contributeGoalUseCase'
import { CreateGoalUseCase } from '@application/use-cases/goal/createGoalUseCase'
import { DeleteGoalUseCase } from '@application/use-cases/goal/deleteGoalUseCase'
import { GetGoalsUseCase } from '@application/use-cases/goal/getGoalsUseCase'
import { UpdateGoalUseCase } from '@application/use-cases/goal/updateGoalUseCase'

// -Infrastructure's imports
import prisma from '@infrastructure/database/prisma/prismaClient'
import { GoalPrismaRepository } from '@infrastructure/repositories/prisma/goal/goalPrismaRepository'

// -Presentation's imports
import { GoalController } from '@presentation/controllers/goal.controller'
import { verifyAuth } from '@presentation/middlewares/jwt/verifyAuth'
import { contributeGoalSchema } from '@presentation/middlewares/validators/schemas/goal/contributeGoalValidation'
import { createGoalSchema } from '@presentation/middlewares/validators/schemas/goal/createGoalValidation'
import { goalIdSchema } from '@presentation/middlewares/validators/schemas/goal/goalIdValidation'
import { updateGoalSchema } from '@presentation/middlewares/validators/schemas/goal/updateGoalValidation'
import { validateSchema } from '@presentation/middlewares/validators/validationMiddleware'
import { validateParamsSchema } from '@presentation/middlewares/validators/validationParamsMiddleware'

// -Express imports
import { Router } from 'express'

// Create an instance of the Express router
const router = Router()

const goalPrismaRepository = new GoalPrismaRepository(prisma)

const getGoalsUseCase = new GetGoalsUseCase(goalPrismaRepository)
const createGoalUseCase = new CreateGoalUseCase(goalPrismaRepository)
const updateGoalUseCase = new UpdateGoalUseCase(goalPrismaRepository)
const deleteGoalUseCase = new DeleteGoalUseCase(goalPrismaRepository)
const contributeGoalUseCase = new ContributeGoalUseCase(goalPrismaRepository)

const goalController = new GoalController(getGoalsUseCase, createGoalUseCase, updateGoalUseCase, deleteGoalUseCase, contributeGoalUseCase)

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

export { router }
