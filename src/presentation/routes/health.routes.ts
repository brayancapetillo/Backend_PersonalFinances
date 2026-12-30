/**
 * @file health.routes.ts
 * @description Tells the devices whether they can count on this server.
 * @module Routes/Health
 */

// -Express imports
import { Request, Response, Router } from 'express'

// -Prisma client's import
import prisma from '@infrastructure/database/prisma/prismaClient'

// -Utility imports for HTTP responses and error handling
import { serverErrorStatusCodes } from '@shared/constants/http/serverStatusCode'
import { successStatusCodes } from '@shared/constants/http/successStatusCode'
import { HttpError } from '@shared/utils/error/httpError'
import { errorResponseHttp } from '@shared/utils/errorResponseHttp'
import { successResponseHttp } from '@shared/utils/successResponseHttp'

const router = Router()

/**
 * Whether the server and its database answer. After turning the computer on,
 * the database can take longer than the server.
 *
 * @name GET /_api/v/health
 */
router.get('/', (_req: Request, res: Response): void => {
  prisma.$queryRaw`SELECT 1 AS alive`
    .then(() => successResponseHttp<null>(res, { statusCode: successStatusCodes.OK, data: null, message: 'ready' }))
    .catch(() => { void errorResponseHttp(res, new HttpError(serverErrorStatusCodes.SERVICE_UNAVAILABLE, 'the database does not answer')) })
})

export { router }
