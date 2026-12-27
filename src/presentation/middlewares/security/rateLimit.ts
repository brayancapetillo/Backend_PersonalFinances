/**
 * @file rateLimit.ts
 * @description Limits how many requests one address can make to the endpoints
 * that anybody can call without a session.
 *
 * Locking an account stops whoever tries many passwords on it; this stops
 * whoever tries one password on many accounts, or registers them in bulk.
 *
 * @module Middleware/Security
 */

// -Library and tool imports
import { rateLimit, RateLimitRequestHandler } from 'express-rate-limit'
import { Request, Response } from 'express'

// -Constant's import
import { MS_PER_MINUTE } from '@shared/constants/auth/security'

// -Utility imports for HTTP responses and error handling
import { clientErrorStatusCodes } from '@shared/constants/http/clientErroStatusCode'
import { HttpError } from '@shared/utils/error/httpError'
import { errorResponseHttp } from '@shared/utils/errorResponseHttp'

/** Minutes the requests are counted for. */
const WINDOW_MINUTES: number = 15

/**
 * A limit by address. The count lives in memory, so each server has its own
 * and it starts over when it restarts.
 *
 * @param {number} limit - Requests allowed.
 * @param {boolean} skipSuccessfulRequests - Whether only the ones that fail count.
 * @returns {RateLimitRequestHandler}
 */
const limitTo = (limit: number, skipSuccessfulRequests: boolean = false): RateLimitRequestHandler => rateLimit({
  windowMs: WINDOW_MINUTES * MS_PER_MINUTE,
  limit,
  skipSuccessfulRequests,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: (_req: Request, res: Response): void => {
    void errorResponseHttp(res, new HttpError(clientErrorStatusCodes.TOO_MANY_REQUESTS, 'too many attempts'))
  }
})

/** For signing in: a family or an office shares the address, so only the failures count. */
export const signInLimit: RateLimitRequestHandler = limitTo(30, true)

/** For what creates accounts, sends emails or uses their links. */
export const accountLimit: RateLimitRequestHandler = limitTo(20)
