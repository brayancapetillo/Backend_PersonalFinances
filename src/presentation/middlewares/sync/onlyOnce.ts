/**
 * @file onlyOnce.ts
 * @description Registers once a change that a device may send more than once.
 * @module Middlewares/Sync
 */

// -Express imports
import { NextFunction, Request, RequestHandler, Response } from 'express'

// -Interface's imports
import { ISyncedOperationRepository, savedAnswer } from '@domain/interfaces/syncedOperationRepository'

// -Utility imports for HTTP responses and error handling
import { clientErrorStatusCodes } from '@shared/constants/http/clientErroStatusCode'
import { HttpError } from '@shared/utils/error/httpError'
import { errorResponseHttp } from '@shared/utils/errorResponseHttp'
import { authenticatedUserId } from '@shared/utils/request/authenticatedUserId'

/** Header with the identifier of the change. */
export const OPERATION_HEADER: string = 'Idempotency-Key'

/** The identifiers are UUIDs, written by the device. */
const OPERATION_KEY: RegExp = /^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/i

/**
 * A device that loses the connection does not know whether its change arrived,
 * so it sends it again with the same identifier. The first time it goes on; the
 * next ones get the same answer without touching anything.
 *
 * What was refused is forgotten, since nothing was registered. If the server
 * stops halfway there is no answer to repeat: it says so instead of guessing.
 *
 * @param {ISyncedOperationRepository} operations - Where the changes are kept.
 * @returns {RequestHandler}
 */
export const onlyOnce = (operations: ISyncedOperationRepository): RequestHandler => (req: Request, res: Response, next: NextFunction): void => {
  const key: string | undefined = req.header(OPERATION_HEADER)
  if (key === undefined) { next(); return }

  void register(operations, key, req, res, next).catch((error: Error) => { void errorResponseHttp(res, error) })
}

/**
 * @param {ISyncedOperationRepository} operations - Where the changes are kept.
 * @param {string} key - What identifies the change.
 * @param {Request} req - The request, already authenticated.
 * @param {Response} res - Its response.
 * @param {NextFunction} next - Registers the change.
 * @returns {Promise<void>}
 */
const register = async (operations: ISyncedOperationRepository, key: string, req: Request, res: Response, next: NextFunction): Promise<void> => {
  if (!OPERATION_KEY.test(key)) throw new HttpError(clientErrorStatusCodes.BAD_REQUEST, 'invalid operation key')

  const idUser: number = authenticatedUserId(req)

  if (!await operations.claim(idUser, key)) {
    const answer: savedAnswer | null = await operations.find(idUser, key)
    if (answer === null) throw new HttpError(clientErrorStatusCodes.CONFLICT, 'the operation has no answer yet')

    res.status(answer.status).type('json').send(answer.response)
    return
  }

  const send = res.send.bind(res)
  // The answer is kept before it leaves: once the device has it, it is there to repeat
  res.send = (body?: any): Response => {
    res.send = send
    const isDone: boolean = res.statusCode < 400
    const kept: Promise<void> = isDone
      ? operations.complete(idUser, key, { status: res.statusCode, response: typeof body === 'string' ? body : JSON.stringify(body) ?? '' })
      : operations.release(idUser, key)

    kept
      .catch((error: Error) => console.error(`The answer of operation ${key} could not be kept`, error.message))
      .finally(() => send(body))

    return res
  }

  next()
}
