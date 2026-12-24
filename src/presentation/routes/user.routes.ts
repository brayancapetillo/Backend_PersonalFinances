/**
 * @file user.routes.ts
 * @description Defines routes related to user operations.
 */

// -Express imports
import { Router } from 'express'

// -Prisma imports
import prisma from '@infrastructure/database/prisma/prismaClient'

// -Repository's imports
import { UserPFPrismaRepository } from '@infrastructure/repositories/prisma/userPF/userPFPrismaRepository'

// -Controller's imports
import { UserController } from '@presentation/controllers/user.controller'

// -Middleware's imports
import { verifyAuth } from '@presentation/middlewares/jwt/verifyAuth'
import { changePasswordSchema } from '@presentation/middlewares/validators/schemas/user/changePasswordValidation'
import { updatePhotoSchema } from '@presentation/middlewares/validators/schemas/user/updatePhotoValidation'
import { updateProfileSchema } from '@presentation/middlewares/validators/schemas/user/updateProfileValidation'
import { validateSchema } from '@presentation/middlewares/validators/validationMiddleware'

// -Service's imports
import { BcryptService } from '@infrastructure/services/auth/bcrypt.service'

// -Use Case's imports
import { ChangePasswordUseCase } from '@application/use-cases/user/changePasswordUseCase'
import { GetProfileUseCase } from '@application/use-cases/user/getProfileUseCase'
import { GetSexesUseCase } from '@application/use-cases/user/getSexesUseCase'
import { UpdatePhotoUseCase } from '@application/use-cases/user/updatePhotoUseCase'
import { UpdateProfileUseCase } from '@application/use-cases/user/updateProfileUseCase'
import { GetAccountsUserUseCase } from '@application/use-cases/user/getAccountsUserUseCase'

// Create an instance of the user prisma repository
const userPFPrismaRepository = new UserPFPrismaRepository(prisma)

// Create an instance of the use case for getting user accounts
const getAccountsUserUseCase = new GetAccountsUserUseCase(userPFPrismaRepository)

// Create the instances of the use cases behind the settings screen
const getProfileUseCase = new GetProfileUseCase(userPFPrismaRepository)
const updateProfileUseCase = new UpdateProfileUseCase(userPFPrismaRepository)
const changePasswordUseCase = new ChangePasswordUseCase(userPFPrismaRepository, new BcryptService())
const updatePhotoUseCase = new UpdatePhotoUseCase(userPFPrismaRepository)
const getSexesUseCase = new GetSexesUseCase(userPFPrismaRepository)

// Create an instance of the user controller
const userController = new UserController(
  getAccountsUserUseCase,
  getProfileUseCase,
  updateProfileUseCase,
  changePasswordUseCase,
  updatePhotoUseCase,
  getSexesUseCase
)

// Create an instance of the Express router
const router = Router()

/**
 * @route GET /:idUser/accounts
 * @description Retrieves all accounts associated with a specific user.
 * @param {string} idUser - The ID of the user whose accounts are being retrieved.
 * @access Private - Requires authentication.
 * @middleware verifyAuth - Validates the authentication token.
 * @returns {successResponseOptions<Account[]>} 200 - An array of user accounts.
 * @returns {errorResponse} 404 - User not found.
 * @returns {errorResponse} 500 - Internal server error.
 */
router.get('/:idUser/accounts', verifyAuth, userController.getAccountsUser.bind(userController))

/**
 * @route GET /profile
 * @description Retrieves the profile of the authenticated user.
 * @access Private - Requires authentication.
 */
router.get('/profile', verifyAuth, userController.getProfile.bind(userController))

/**
 * @route PUT /profile
 * @description Updates the personal data of the authenticated user.
 * @access Private - Requires authentication.
 * @returns {errorResponse} 409 - Phone number already registered.
 */
router.put('/profile', verifyAuth, validateSchema(updateProfileSchema), userController.updateProfile.bind(userController))

/**
 * @route PUT /photo
 * @description Changes or removes the picture of the authenticated user.
 * @access Private - Requires authentication.
 */
router.put('/photo', verifyAuth, validateSchema(updatePhotoSchema), userController.updatePhoto.bind(userController))

/**
 * @route GET /sexes
 * @description Lists the options of the sex field.
 * @access Private - Requires authentication.
 */
router.get('/sexes', verifyAuth, userController.getSexes.bind(userController))

/**
 * @route PUT /password
 * @description Changes the password of the authenticated user.
 * @access Private - Requires authentication.
 * @returns {errorResponse} 400 - Wrong current password, or the new one is not acceptable.
 */
router.put('/password', verifyAuth, validateSchema(changePasswordSchema), userController.changePassword.bind(userController))

export { router }
