/**
 * @file twoFactor.routes.ts
 * @description Defines the routes that turn the two-step verification on and off.
 * @module Routes/TwoFactor
 */

// -Express imports
import { Router } from 'express'

// -Use Case's import
import { DisableTwoFactorUseCase } from '@application/use-cases/twoFactor/disableTwoFactorUseCase'
import { EnableTwoFactorUseCase } from '@application/use-cases/twoFactor/enableTwoFactorUseCase'
import { SetupTwoFactorUseCase } from '@application/use-cases/twoFactor/setupTwoFactorUseCase'

// -Prisma client and repository imports
import prisma from '@infrastructure/database/prisma/prismaClient'
import { TwoFactorPrismaRepository } from '@infrastructure/repositories/prisma/twoFactor/twoFactorPrismaRepository'
import { UserPFPrismaRepository } from '@infrastructure/repositories/prisma/userPF/userPFPrismaRepository'

// -Service's imports
import { TwoFactorChecker } from '@application/services/auth/twoFactorChecker'
import { BcryptService } from '@infrastructure/services/auth/bcrypt.service'
import { TwoFactorService } from '@infrastructure/services/auth/twoFactor.service'

// -Controller's import
import { TwoFactorController } from '@presentation/controllers/twoFactor.controller'

// -Middleware's imports
import { verifyAuth } from '@presentation/middlewares/jwt/verifyAuth'
import { signInLimit } from '@presentation/middlewares/security/rateLimit'
import { disableTwoFactorSchema, enableTwoFactorSchema, setupTwoFactorSchema } from '@presentation/middlewares/validators/schemas/auth/twoFactorValidation'
import { validateSchema } from '@presentation/middlewares/validators/validationMiddleware'

// Create the instances of the repositories and the services
const userPFPrismaRepository = new UserPFPrismaRepository(prisma)
const twoFactorPrismaRepository = new TwoFactorPrismaRepository(prisma)
const bcryptService = new BcryptService()
const twoFactorService = new TwoFactorService()
const twoFactorChecker = new TwoFactorChecker(twoFactorPrismaRepository, twoFactorService)

// Create an instance of the controller with its use cases
const twoFactorController = new TwoFactorController(
  new SetupTwoFactorUseCase(userPFPrismaRepository, twoFactorPrismaRepository, twoFactorService, bcryptService),
  new EnableTwoFactorUseCase(userPFPrismaRepository, twoFactorPrismaRepository, twoFactorService),
  new DisableTwoFactorUseCase(userPFPrismaRepository, twoFactorPrismaRepository, twoFactorChecker, bcryptService)
)

// Create an instance of the Express router
const router = Router()

/**
 * @route POST /setup
 * @description Shares a new secret with the authenticator app. It does nothing until it is enabled.
 * @access Private - Requires authentication and the password.
 */
router.post('/setup', signInLimit, verifyAuth, validateSchema(setupTwoFactorSchema), twoFactorController.setup.bind(twoFactorController))

/**
 * @route POST /enable
 * @description Turns the verification on with the first code of the app, and returns the recovery codes.
 * @access Private - Requires authentication.
 */
router.post('/enable', signInLimit, verifyAuth, validateSchema(enableTwoFactorSchema), twoFactorController.enable.bind(twoFactorController))

/**
 * @route POST /disable
 * @description Turns the verification off.
 * @access Private - Requires authentication, the password and a code.
 */
router.post('/disable', signInLimit, verifyAuth, validateSchema(disableTwoFactorSchema), twoFactorController.disable.bind(twoFactorController))

export { router }
