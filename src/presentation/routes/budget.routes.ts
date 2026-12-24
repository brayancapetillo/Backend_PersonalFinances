// -Use case's imports
import { CreateBudgetUseCase } from '@application/use-cases/budget/createBudgetUseCase'
import { DeleteBudgetUseCase } from '@application/use-cases/budget/deleteBudgetUseCase'
import { GetBudgetOverviewUseCase } from '@application/use-cases/budget/getBudgetOverviewUseCase'
import { UpdateBudgetUseCase } from '@application/use-cases/budget/updateBudgetUseCase'

// -Infrastructure's imports
import prisma from '@infrastructure/database/prisma/prismaClient'
import { BudgetPrismaRepository } from '@infrastructure/repositories/prisma/budget/budgetPrismaRepository'
import { CategoryPrismaRepository } from '@infrastructure/repositories/prisma/category/categoryPrismaRepository'
import { TransactionPFPrismaRepository } from '@infrastructure/repositories/prisma/transactionPF/transactionPFPrismaRepository'

// -Presentation's imports
import { BudgetController } from '@presentation/controllers/budget.controller'
import { verifyAuth } from '@presentation/middlewares/jwt/verifyAuth'
import { createBudgetSchema } from '@presentation/middlewares/validators/schemas/budget/createBudgetValidation'
import { budgetIdSchema } from '@presentation/middlewares/validators/schemas/budget/budgetIdValidation'
import { getBudgetsSchema } from '@presentation/middlewares/validators/schemas/budget/getBudgetsValidation'
import { updateBudgetSchema } from '@presentation/middlewares/validators/schemas/budget/updateBudgetValidation'
import { validateSchema } from '@presentation/middlewares/validators/validationMiddleware'
import { validateParamsSchema } from '@presentation/middlewares/validators/validationParamsMiddleware'
import { validateQuerySchema } from '@presentation/middlewares/validators/validationQueryMiddleware'

// -Express imports
import { Router } from 'express'

// Create an instance of the Express router
const router = Router()

const budgetPrismaRepository = new BudgetPrismaRepository(prisma)
const transactionPFPrismaRepository = new TransactionPFPrismaRepository(prisma)
const categoryPrismaRepository = new CategoryPrismaRepository(prisma)

const getBudgetOverviewUseCase = new GetBudgetOverviewUseCase(budgetPrismaRepository, transactionPFPrismaRepository, categoryPrismaRepository)
const createBudgetUseCase = new CreateBudgetUseCase(budgetPrismaRepository, categoryPrismaRepository)
const updateBudgetUseCase = new UpdateBudgetUseCase(budgetPrismaRepository)
const deleteBudgetUseCase = new DeleteBudgetUseCase(budgetPrismaRepository)

const budgetController = new BudgetController(getBudgetOverviewUseCase, createBudgetUseCase, updateBudgetUseCase, deleteBudgetUseCase)

router.get('/', verifyAuth, validateQuerySchema(getBudgetsSchema), budgetController.getBudgets.bind(budgetController))

router.post('/', verifyAuth, validateSchema(createBudgetSchema), budgetController.createBudget.bind(budgetController))

router.put('/:id', verifyAuth, validateParamsSchema(budgetIdSchema), validateSchema(updateBudgetSchema), budgetController.updateBudget.bind(budgetController))

router.delete('/:id', verifyAuth, validateParamsSchema(budgetIdSchema), budgetController.deleteBudget.bind(budgetController))

export { router }
