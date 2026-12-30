/**
 * @file push.routes.ts
 * @description Defines the routes of the notices.
 */

// -Express imports
import { Router } from 'express'

// -Prisma imports
import prisma from '@infrastructure/database/prisma/prismaClient'

// -Repository's import
import { PushPrismaRepository } from '@infrastructure/repositories/prisma/push/pushPrismaRepository'

// -Use case's import
import { SendTestNoticeUseCase } from '@application/use-cases/push/sendTestNoticeUseCase'

// -Service's import
import { PushService } from '@infrastructure/services/push/push.service'

// -Controller's import
import { PushController } from '@presentation/controllers/push.controller'

// -Middleware's imports
import { verifyAuth } from '@presentation/middlewares/jwt/verifyAuth'
import { pushSubscriptionSchema, removeSubscriptionSchema } from '@presentation/middlewares/validators/schemas/push/pushSubscriptionValidation'
import { validateSchema } from '@presentation/middlewares/validators/validationMiddleware'

const router = Router()

const pushRepository = new PushPrismaRepository(prisma)
const pushService = new PushService()
const pushController = new PushController(pushRepository, pushService, new SendTestNoticeUseCase(pushRepository, pushService))

/**
 * @route GET /key
 * @description Key a browser needs to accept the notices.
 * @access Private - Requires authentication.
 */
router.get('/key', verifyAuth, pushController.getPublicKey.bind(pushController))

/**
 * @route POST /subscription
 * @description Stores a browser of the user.
 * @access Private - Requires authentication.
 */
router.post('/subscription', verifyAuth, validateSchema(pushSubscriptionSchema), pushController.subscribe.bind(pushController))

/**
 * @route POST /unsubscription
 * @description Forgets a browser of the user. The address travels in the body because it is a secret.
 * @access Private - Requires authentication.
 */
router.post('/unsubscription', verifyAuth, validateSchema(removeSubscriptionSchema), pushController.unsubscribe.bind(pushController))

/**
 * Sends a notice to the browsers of the user, to see that they arrive.
 *
 * @name POST /_api/v/push/test
 */
router.post('/test', verifyAuth, pushController.test.bind(pushController))

export { router }
