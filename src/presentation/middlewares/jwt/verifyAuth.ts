import { signInSummary } from '@application/dtos/auth/signIn.dto'
import { clientErrorStatusCodes } from '@shared/constants/http/clientErroStatusCode'
import { serverErrorStatusCodes } from '@shared/constants/http/serverStatusCode'
import { HttpError } from '@shared/utils/error/httpError'
import { errorResponseHttp } from '@shared/utils/errorResponseHttp'
import prisma from '@infrastructure/database/prisma/prismaClient'
import { SyncedOperationPrismaRepository } from '@infrastructure/repositories/prisma/syncedOperation/syncedOperationPrismaRepository'
import { onlyOnce } from '@presentation/middlewares/sync/onlyOnce'
import { NextFunction, Request, RequestHandler, Response } from 'express'
import passport from 'passport'

const authenticate = (req: Request, res: Response, next: NextFunction): void => {
  passport.authenticate('jwt', { session: false }, (err: Error, user: signInSummary | false): void => {
    if (err !== null) {
      void errorResponseHttp(res, new HttpError(serverErrorStatusCodes.INTERNAL_SERVER_ERROR, 'error authenticate token')); return
    }

    if (user === false) {
      void errorResponseHttp(res, new HttpError(clientErrorStatusCodes.UNAUTHORIZED, 'invalid token')); return
    }

    const dataUser: signInSummary = { id: user.id, name: user.name }
    req.user = dataUser

    next()
  })(req, res, next)
}

/**
 * What every private route goes through: it says who is asking and, if the
 * change comes with an identifier, makes sure it is registered once.
 */
export const verifyAuth: RequestHandler[] = [authenticate, onlyOnce(new SyncedOperationPrismaRepository(prisma))]
