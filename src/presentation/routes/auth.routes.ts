/**
 * @file auth.routes.ts
 * @description This file defines the authentication-related routes for the API.
 * It handles user registration (signUp), login (signIn), token refresh (refreshToken) and the links sent by
 * email to confirm an address or recover a password.
 *
 * @module Routes/Auth
 */

// -Express imports
import { Router } from 'express'

// -Use Case's import
import { RefreshTokenUseCase } from '@application/use-cases/auth/refreshTokenUseCase'
import { SignInTwoFactorUseCase } from '@application/use-cases/auth/signInTwoFactorUseCase'
import { SignInUseCase } from '@application/use-cases/auth/signInUseCase'
import { SignUpUseCase } from '@application/use-cases/auth/signUpCaseUse'
import { ResetPasswordUseCase } from '@application/use-cases/auth/resetPasswordUseCase'
import { SendAccountLinkUseCase } from '@application/use-cases/auth/sendAccountLinkUseCase'
import { VerifyEmailUseCase } from '@application/use-cases/auth/verifyEmailUseCase'

// -Prisma client and repository imports
import { EmailTokenPrismaRepository } from '@infrastructure/repositories/prisma/emailToken/emailTokenPrismaRepository'
import { TwoFactorPrismaRepository } from '@infrastructure/repositories/prisma/twoFactor/twoFactorPrismaRepository'
import { UserPFPrismaRepository } from '@infrastructure/repositories/prisma/userPF/userPFPrismaRepository'
import prisma from '@infrastructure/database/prisma/prismaClient'

// -Service's imports
import { AccountMailer } from '@application/services/auth/accountMailer'
import { SignInAttempts } from '@application/services/auth/signInAttempts'
import { TwoFactorChecker } from '@application/services/auth/twoFactorChecker'
import { BcryptService } from '@infrastructure/services/auth/bcrypt.service'
import { TwoFactorService } from '@infrastructure/services/auth/twoFactor.service'
import { TokenService } from '@infrastructure/services/jwt/token.service'
import { MailService } from '@infrastructure/services/mail/mail.service'

// -Controller's import
import { AuthController } from '@presentation/controllers/auth.controller'

// -Middleware's import
import { accountLimit, signInLimit } from '@presentation/middlewares/security/rateLimit'

// -Validation schema's imports
import { emailSchema, resetPasswordSchema, verifyEmailSchema } from '@presentation/middlewares/validators/schemas/auth/emailTokenValidation'
import { signInSchema } from '@presentation/middlewares/validators/schemas/auth/signInValidation'
import { signUpSchema } from '@presentation/middlewares/validators/schemas/auth/signUpValidation'
import { signInTwoFactorSchema } from '@presentation/middlewares/validators/schemas/auth/twoFactorValidation'
import { validateSchema } from '@presentation/middlewares/validators/validationMiddleware'

// Create an instance of the Express router
const router = Router()

// Create service instances
const bcryptService = new BcryptService()
const tokenService = new TokenService()

// Create repository instances
const userPFPrismaRepository = new UserPFPrismaRepository(prisma)
const emailTokenPrismaRepository = new EmailTokenPrismaRepository(prisma)

// Create the service that sends the links
const accountMailer = new AccountMailer(emailTokenPrismaRepository, new MailService())

// Create the services that watch over the sign-in
const signInAttempts = new SignInAttempts(userPFPrismaRepository)
const twoFactorChecker = new TwoFactorChecker(new TwoFactorPrismaRepository(prisma), new TwoFactorService())

// Create use case instances
const signUpCaseUse = new SignUpUseCase(userPFPrismaRepository, bcryptService, accountMailer)
const signInUseCase = new SignInUseCase(userPFPrismaRepository, bcryptService, tokenService, signInAttempts)
const signInTwoFactorUseCase = new SignInTwoFactorUseCase(userPFPrismaRepository, tokenService, twoFactorChecker, signInAttempts)
const refreshTokenUseCase = new RefreshTokenUseCase(tokenService, userPFPrismaRepository)
const sendAccountLinkUseCase = new SendAccountLinkUseCase(userPFPrismaRepository, accountMailer)
const verifyEmailUseCase = new VerifyEmailUseCase(emailTokenPrismaRepository)
const resetPasswordUseCase = new ResetPasswordUseCase(emailTokenPrismaRepository, userPFPrismaRepository, bcryptService, accountMailer)

// Create controller instance
const authController = new AuthController(
  signUpCaseUse,
  signInUseCase,
  refreshTokenUseCase,
  sendAccountLinkUseCase,
  verifyEmailUseCase,
  resetPasswordUseCase,
  signInTwoFactorUseCase
)

/**
 * POST /signUp
 * Router for user registration.
 * Validates the inputs schema before calling the sign-up use case.
 */
router.post('/signUp', accountLimit, validateSchema(signUpSchema), authController.signUp.bind(authController))

/**
 * POST /signIn
 * Router for user sign in.
 * Validates the inputs schema before calling the sign-in use case.
 */
router.post('/signIn', signInLimit, validateSchema(signInSchema), authController.signIn.bind(authController))

/**
 * POST /signInTwoFactor
 * Finishes a sign in with the code of the second step.
 */
router.post('/signInTwoFactor', signInLimit, validateSchema(signInTwoFactorSchema), authController.signInTwoFactor.bind(authController))

/**
 * POST /signOut
 * Takes the session out of the browser.
 */
router.post('/signOut', authController.signOut.bind(authController))

/**
 * POST /refreshToken
 * Route for refreshing JWT access tokens.
 * The refresh token comes in the cookie of the session, so there is no body to validate.
 */
router.post('/refreshToken', authController.refreshToken.bind(authController))

/**
 * POST /resendVerification
 * Sends again the link that confirms an email.
 */
router.post('/resendVerification', accountLimit, validateSchema(emailSchema), authController.resendVerification.bind(authController))

/**
 * POST /verifyEmail
 * Confirms an email with the token of its link.
 */
router.post('/verifyEmail', accountLimit, validateSchema(verifyEmailSchema), authController.verifyEmail.bind(authController))

/**
 * POST /forgotPassword
 * Sends the link that recovers a password.
 */
router.post('/forgotPassword', accountLimit, validateSchema(emailSchema), authController.forgotPassword.bind(authController))

/**
 * POST /resetPassword
 * Sets a new password with the token of its link.
 */
router.post('/resetPassword', accountLimit, validateSchema(resetPasswordSchema), authController.resetPassword.bind(authController))

// Export the configured router
export { router }
