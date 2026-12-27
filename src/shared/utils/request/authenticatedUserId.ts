// -DTO's import
import { signInSummary } from '@application/dtos/auth/signIn.dto'

// -Utility imports for HTTP responses and error handling
import { clientErrorStatusCodes } from '@shared/constants/http/clientErroStatusCode'
import { HttpError } from '@shared/utils/error/httpError'

// -Express imports
import { Request } from 'express'

/**
 * The caller, taken from the access token and never from the request, so there
 * is no identifier somebody could change to act on the data of another user.
 *
 * @param {Request} req - The request.
 * @returns {number} The authenticated user.
 * @throws {HttpError} When the token carried no user.
 */
export const authenticatedUserId = (req: Request): number => {
  const authenticatedUser: signInSummary | undefined = req.user as signInSummary | undefined
  if (authenticatedUser?.id === undefined) throw new HttpError(clientErrorStatusCodes.UNAUTHORIZED, 'invalid token')

  return authenticatedUser.id
}
